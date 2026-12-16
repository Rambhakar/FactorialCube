import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
   Headset,
   Plus,
   Search,
   MessageCircle,
   Clock3,
   CheckCircle2,
   AlertCircle,
   X,
   Send,
   LifeBuoy,
   ChevronRight,
   CalendarDays,
   UserRound,
   Ticket,
   RefreshCw,
   Bell,
   ShieldCheck,
   Inbox,
   Sparkles,
   ArrowUpRight,
   CircleCheck,
   CircleDot,
   MessageSquareText,
} from "lucide-react";
import { api } from "../../services/api";

type TicketMessage = {
   _id?: string;
   senderRole?: "client" | "admin" | string;
   sender?: { role?: string; firstName?: string; lastName?: string } | string;
   message: string;
   createdAt: string;
};

type SupportTicket = {
   _id: string;
   ticketNumber: string;
   subject: string;
   category: string;
   description: string;
   createdAt: string;
   lastMessageAt?: string;
   status: string;
   priority: string;
   messages?: TicketMessage[];
   assignedTo?: { firstName?: string; lastName?: string } | string | null;
};

type TicketFilter = "All" | "Open" | "In Progress" | "Waiting for You" | "Resolved" | "Closed";
type SeenMessageMap = Record<string, string[]>;

const SEEN_STORAGE_KEY = "fc_client_support_seen_messages_v1";
const POLL_INTERVAL_MS = 15_000;
const PAGE_SIZE = 50;

const categoryOptions = [
   { value: "technical", label: "Technical Support", detail: "Website bugs, errors and technical issues", icon: Headset },
   { value: "billing", label: "Billing & Payments", detail: "Invoices, payments and receipts", icon: CircleCheck },
   { value: "project", label: "Project Assistance", detail: "Project progress, changes and delivery", icon: Ticket },
   { value: "general", label: "General Enquiry", detail: "Anything else you need help with", icon: MessageCircle },
];

const priorityOptions = [
   { value: "low", label: "Low" },
   { value: "medium", label: "Medium" },
   { value: "high", label: "High" },
   { value: "urgent", label: "Urgent" },
];

function getPayload<T>(response: any): T {
   return (response?.data?.data ?? response?.data ?? response) as T;
}

function getMessageRole(message: TicketMessage): string {
   if (message.senderRole) return String(message.senderRole).toLowerCase();
   if (message.sender && typeof message.sender === "object" && message.sender.role) {
      return String(message.sender.role).toLowerCase();
   }
   return "client";
}

function messageIdentity(message: TicketMessage): string {
   return message._id || `${message.createdAt}|${getMessageRole(message)}|${message.message}`;
}

function readSeenMap(): SeenMessageMap {
   try {
      const raw = localStorage.getItem(SEEN_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as SeenMessageMap;
      return parsed && typeof parsed === "object" ? parsed : {};
   } catch {
      return {};
   }
}

function writeSeenMap(value: SeenMessageMap) {
   try {
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(value));
   } catch (error) {
      console.warn("Could not persist support message read state:", error);
   }
}

function statusLabel(status: string): TicketFilter | "Unknown" {
   const normalized = String(status || "").toLowerCase().replace(/[\s-]+/g, "_");
   const labels: Record<string, TicketFilter> = {
      open: "Open",
      in_progress: "In Progress",
      "in progress": "In Progress",
      waiting_for_client: "Waiting for You",
      waiting_for_you: "Waiting for You",
      resolved: "Resolved",
      closed: "Closed",
   };
   return labels[normalized] || "Unknown";
}

function statusClasses(status: string) {
   const label = statusLabel(status);
   if (label === "Resolved" || label === "Closed") {
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
   }
   if (label === "In Progress") {
      return "border-sky-400/20 bg-sky-400/10 text-sky-300";
   }
   if (label === "Waiting for You") {
      return "border-violet-400/20 bg-violet-400/10 text-violet-300";
   }
   return "border-amber-400/20 bg-amber-400/10 text-amber-300";
}

function priorityLabel(priority: string) {
   const value = String(priority || "medium").toLowerCase();
   return value.charAt(0).toUpperCase() + value.slice(1);
}

function priorityClasses(priority: string) {
   const value = String(priority || "medium").toLowerCase();
   if (value === "urgent" || value === "high") return "bg-rose-400/10 text-rose-300 border-rose-400/20";
   if (value === "low") return "bg-emerald-400/10 text-emerald-300 border-emerald-400/20";
   return "bg-amber-400/10 text-amber-300 border-amber-400/20";
}

function formatDate(value?: string | null, withTime = false) {
   if (!value) return "Just now";
   const date = new Date(value);
   if (Number.isNaN(date.getTime())) return "Just now";
   return date.toLocaleString("en-IN", withTime
      ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
      : { day: "2-digit", month: "short", year: "numeric" }
   );
}

function formatRelative(value?: string | null) {
   if (!value) return "Recently";
   const time = new Date(value).getTime();
   if (!Number.isFinite(time)) return "Recently";
   const mins = Math.max(0, Math.floor((Date.now() - time) / 60_000));
   if (mins < 1) return "Just now";
   if (mins < 60) return `${mins}m ago`;
   const hours = Math.floor(mins / 60);
   if (hours < 24) return `${hours}h ago`;
   const days = Math.floor(hours / 24);
   return `${days}d ago`;
}

async function mapWithConcurrency<T, R>(
   items: T[],
   concurrency: number,
   task: (item: T) => Promise<R>
): Promise<Array<R | null>> {
   const results: Array<R | null> = new Array(items.length).fill(null);
   let nextIndex = 0;
   const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (true) {
         const index = nextIndex++;
         if (index >= items.length) return;
         try {
            results[index] = await task(items[index]);
         } catch (error) {
            console.warn("Support ticket detail refresh failed:", error);
            results[index] = null;
         }
      }
   });
   await Promise.all(workers);
   return results;
}

function getLatestMessage(ticket: SupportTicket): TicketMessage | undefined {
   const messages = ticket.messages ?? [];
   return messages.length ? messages[messages.length - 1] : undefined;
}

export default function ClientSupport() {
   const [tickets, setTickets] = useState<SupportTicket[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState<TicketFilter>("All");
   const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
   const [showCreateModal, setShowCreateModal] = useState(false);
   const [loading, setLoading] = useState(true);
   const [refreshing, setRefreshing] = useState(false);
   const [detailLoading, setDetailLoading] = useState(false);
   const [submitting, setSubmitting] = useState(false);
   const [error, setError] = useState("");
   const [notice, setNotice] = useState("");
   const [messageAlert, setMessageAlert] = useState<{ count: number; ticketIds: string[] } | null>(null);
   const [unreadByTicket, setUnreadByTicket] = useState<Record<string, number>>({});

   const [subject, setSubject] = useState("");
   const [category, setCategory] = useState("technical");
   const [priority, setPriority] = useState("medium");
   const [description, setDescription] = useState("");
   const [reply, setReply] = useState("");

   const seenRef = useRef<SeenMessageMap>(readSeenMap());
   const announcedRef = useRef<Set<string>>(new Set());
   const lastMessageAtRef = useRef<Record<string, string>>({});
   const hasLoadedRef = useRef(false);
   const syncingRef = useRef(false);
   const selectedTicketIdRef = useRef<string | null>(null);

   const markTicketMessagesSeen = useCallback((ticket: SupportTicket) => {
      const adminMessages = (ticket.messages ?? []).filter((item) => getMessageRole(item) === "admin");
      const existing = new Set(seenRef.current[ticket._id] ?? []);
      adminMessages.forEach((item) => existing.add(messageIdentity(item)));
      seenRef.current = { ...seenRef.current, [ticket._id]: Array.from(existing).slice(-500) };
      writeSeenMap(seenRef.current);
      setUnreadByTicket((current) => ({ ...current, [ticket._id]: 0 }));
   }, []);

   const fetchTicketDetail = useCallback(async (ticketId: string): Promise<SupportTicket> => {
      const response = await api.get(`/client/support/${ticketId}`);
      const payload = getPayload<{ ticket: SupportTicket }>(response);
      if (!payload?.ticket) throw new Error("Ticket details are missing from the server response.");
      return payload.ticket;
   }, []);

   const syncTickets = useCallback(async (isInitial = false, manual = false) => {
      if (syncingRef.current) return;
      syncingRef.current = true;
      if (isInitial) setLoading(true);
      if (manual) setRefreshing(true);
      setError("");

      try {
         const response = await api.get(`/client/support?page=1&limit=${PAGE_SIZE}`);
         const payload = getPayload<{ tickets?: SupportTicket[]; pagination?: { totalPages?: number } }>(response);
         const list = Array.isArray(payload?.tickets) ? payload.tickets : [];

         const oldTimes = lastMessageAtRef.current;
         const ticketsToInspect = !hasLoadedRef.current
            ? list
            : list.filter((ticket) => {
               const previous = oldTimes[ticket._id];
               const current = String(ticket.lastMessageAt || ticket.createdAt || "");
               return !previous || current !== previous;
            });

         const details = await mapWithConcurrency<SupportTicket, SupportTicket>(
            ticketsToInspect,
            5,
            (ticket) => fetchTicketDetail(ticket._id)
         );

         const detailById = new Map<string, SupportTicket>();
         details.forEach((detail, index) => {
            if (detail) detailById.set(detail._id || ticketsToInspect[index]._id, detail);
         });

         // Keep the inbox preview populated with the latest message from each
         // detail response. The list endpoint intentionally omits full messages.
         setTickets((current) => list.map((ticket) => {
            const detail = detailById.get(ticket._id);
            if (detail) return { ...ticket, ...detail };
            const previous = current.find((item) => item._id === ticket._id);
            return previous?.messages ? { ...ticket, messages: previous.messages } : ticket;
         }));

         let freshMessageCount = 0;
         const freshTicketIds = new Set<string>();
         const nextUnread: Record<string, number> = {};

         details.forEach((detail, index) => {
            if (!detail) return;
            const ticketId = detail._id || ticketsToInspect[index]._id;
            const adminMessages = (detail.messages ?? []).filter((item) => getMessageRole(item) === "admin");
            const seen = new Set(seenRef.current[ticketId] ?? []);
            const isCurrentlyOpen = selectedTicketIdRef.current === ticketId;

            if (isCurrentlyOpen) {
               adminMessages.forEach((item) => seen.add(messageIdentity(item)));
               seenRef.current = { ...seenRef.current, [ticketId]: Array.from(seen).slice(-500) };
               setSelectedTicket(detail);
               nextUnread[ticketId] = 0;
               return;
            }

            const unreadMessages = adminMessages.filter((item) => !seen.has(messageIdentity(item)));
            if (unreadMessages.length) {
               nextUnread[ticketId] = unreadMessages.length;
               unreadMessages.forEach((item) => {
                  const identity = `${ticketId}:${messageIdentity(item)}`;
                  if (!announcedRef.current.has(identity)) {
                     announcedRef.current.add(identity);
                     freshMessageCount += 1;
                     freshTicketIds.add(ticketId);
                  }
               });
            } else {
               nextUnread[ticketId] = 0;
            }
         });

         if (Object.keys(seenRef.current).length) writeSeenMap(seenRef.current);

         setUnreadByTicket((current) => {
            const next = { ...current };
            list.forEach((ticket) => {
               if (Object.prototype.hasOwnProperty.call(nextUnread, ticket._id)) {
                  next[ticket._id] = nextUnread[ticket._id];
               }
            });
            Object.keys(next).forEach((ticketId) => {
               if (!list.some((ticket) => ticket._id === ticketId)) delete next[ticketId];
            });
            return next;
         });

         lastMessageAtRef.current = Object.fromEntries(
            list.map((ticket) => [ticket._id, String(ticket.lastMessageAt || ticket.createdAt || "")])
         );
         hasLoadedRef.current = true;

         if (freshMessageCount > 0) {
            setMessageAlert({ count: freshMessageCount, ticketIds: Array.from(freshTicketIds) });
         }
      } catch (err: any) {
         if (isInitial || manual) setError(err?.message || "Unable to load support conversations.");
      } finally {
         syncingRef.current = false;
         setLoading(false);
         setRefreshing(false);
      }
   }, [fetchTicketDetail]);

   useEffect(() => {
      void syncTickets(true);
      const pollId = window.setInterval(() => {
         if (!document.hidden) void syncTickets(false);
      }, POLL_INTERVAL_MS);
      return () => window.clearInterval(pollId);
   }, [syncTickets]);

   const openTicket = async (ticketId: string) => {
      setDetailLoading(true);
      setError("");
      try {
         const detail = await fetchTicketDetail(ticketId);
         selectedTicketIdRef.current = ticketId;
         setSelectedTicket(detail);
         setReply("");
         markTicketMessagesSeen(detail);
         setMessageAlert((current) => {
            if (!current || !current.ticketIds.includes(ticketId)) return current;
            const remainingIds = current.ticketIds.filter((id) => id !== ticketId);
            const remainingCount = remainingIds.reduce((total, id) => total + (unreadByTicket[id] ?? 0), 0);
            return remainingCount > 0 ? { count: remainingCount, ticketIds: remainingIds } : null;
         });
      } catch (err: any) {
         setError(err?.message || "Unable to open this support conversation.");
      } finally {
         setDetailLoading(false);
      }
   };

   const closeTicket = () => {
      selectedTicketIdRef.current = null;
      setSelectedTicket(null);
      setReply("");
   };

   const sendReply = async () => {
      if (!reply.trim() || !selectedTicket || submitting) return;
      setSubmitting(true);
      setError("");
      try {
         const response = await api.post(
            `/client/support/${selectedTicket._id}/replies`,
            { message: reply.trim() }
         );
         const payload = getPayload<{ ticket: SupportTicket }>(response);
         if (payload?.ticket) {
            setSelectedTicket(payload.ticket);
            markTicketMessagesSeen(payload.ticket);
         }
         setReply("");
         await syncTickets(false);
      } catch (err: any) {
         setError(err?.message || "Unable to send your reply.");
      } finally {
         setSubmitting(false);
      }
   };

   const createTicket = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!subject.trim() || !description.trim() || submitting) return;
      setSubmitting(true);
      setError("");
      try {
         await api.post("/client/support", {
            subject: subject.trim(),
            category,
            priority,
            description: description.trim(),
         });
         setSubject("");
         setDescription("");
         setCategory("technical");
         setPriority("medium");
         setShowCreateModal(false);
         setNotice("Your support request has been created. Our team will respond in this conversation.");
         await syncTickets(false, true);
      } catch (err: any) {
         setError(err?.message || "Unable to create your support request.");
      } finally {
         setSubmitting(false);
      }
   };

   const filteredTickets = useMemo(() => {
      const query = search.trim().toLowerCase();
      return tickets.filter((ticket) => {
         const matchesSearch = !query ||
            ticket.ticketNumber?.toLowerCase().includes(query) ||
            ticket.subject?.toLowerCase().includes(query) ||
            ticket.category?.toLowerCase().includes(query);
         return matchesSearch && (filter === "All" || statusLabel(ticket.status) === filter);
      });
   }, [tickets, search, filter]);

   const openCount = tickets.filter((ticket) => statusLabel(ticket.status) === "Open").length;
   const progressCount = tickets.filter((ticket) => statusLabel(ticket.status) === "In Progress").length;
   const resolvedCount = tickets.filter((ticket) => ["Resolved", "Closed"].includes(statusLabel(ticket.status))).length;
   const unreadCounts = Object.keys(unreadByTicket).map((ticketId) => Number(unreadByTicket[ticketId] || 0));
   const unreadTotal = unreadCounts.reduce((total, count) => total + count, 0);
   const unreadTicketCount = unreadCounts.filter((count) => count > 0).length;

   const alertTicket = messageAlert?.ticketIds.length
      ? tickets.find((ticket) => ticket._id === messageAlert.ticketIds[0])
      : undefined;

   return (
      <div className="relative min-h-screen overflow-hidden bg-[#15110e] p-4 text-[#f5e9dc] sm:p-7 lg:p-9">
         <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <motion.div
               animate={{ x: [0, 24, 0], y: [0, -18, 0], scale: [1, 1.08, 1] }}
               transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
               className="absolute -right-40 -top-40 h-[440px] w-[440px] rounded-full bg-[#b87b48]/[0.08] blur-[110px]"
            />
            <motion.div
               animate={{ x: [0, -18, 0], y: [0, 16, 0] }}
               transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
               className="absolute -bottom-48 -left-40 h-[440px] w-[440px] rounded-full bg-[#d3a06a]/[0.05] blur-[120px]"
            />
            <div className="absolute inset-0 opacity-[0.025] [background-image:radial-gradient(#e5bd88_1px,transparent_1px)] [background-size:30px_30px]" />
         </div>

         <div className="relative z-10 mx-auto max-w-[1500px] space-y-7">
            <motion.header
               initial={{ opacity: 0, y: 15 }}
               animate={{ opacity: 1, y: 0 }}
               className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"
            >
               <div>
                  <div className="flex items-center gap-2 text-xs text-[#8e7968]">
                     <span>Client Portal</span><ChevronRight size={13} />
                     <span className="text-[#e5bd88]">Support Center</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                     <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Support Center<span className="text-[#c58b55]">.</span></h1>
                     {unreadTotal > 0 && (
                        <span className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-400/10 px-3 py-1.5 text-xs font-bold text-rose-200">
                           <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                           {unreadTotal} new {unreadTotal === 1 ? "message" : "messages"}
                        </span>
                     )}
                  </div>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a99584]">
                     One place for project questions, billing help and direct conversations with the FactorialCube team.
                  </p>
               </div>
               <div className="flex flex-wrap gap-3">
                  <button
                     onClick={() => void syncTickets(false, true)}
                     disabled={refreshing || loading}
                     className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#49372b] bg-[#211914]/80 px-4 py-3 text-sm font-semibold text-[#e5bd88] transition hover:border-[#9a6b43] hover:bg-[#302219] disabled:opacity-50"
                  >
                     <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} /> Refresh
                  </button>
                  <button
                     onClick={() => { setError(""); setShowCreateModal(true); }}
                     className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c58b55] to-[#e0ad73] px-5 py-3 text-sm font-black text-[#211914] shadow-lg shadow-[#c58b55]/10 transition hover:-translate-y-0.5 hover:brightness-110"
                  >
                     <Plus size={18} /> New Support Ticket
                  </button>
               </div>
            </motion.header>

            <AnimatePresence>
               {messageAlert && messageAlert.count > 0 && (
                  <motion.section
                     initial={{ opacity: 0, y: -12, height: 0 }}
                     animate={{ opacity: 1, y: 0, height: "auto" }}
                     exit={{ opacity: 0, y: -8, height: 0 }}
                     className="overflow-hidden"
                  >
                     <div className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-rose-400/25 bg-gradient-to-r from-[#3a1d1b] via-[#2c1a18] to-[#231714] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.18)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="pointer-events-none absolute -right-8 -top-16 h-44 w-44 rounded-full border-[22px] border-rose-300/[0.06]" />
                        <div className="relative flex items-start gap-3">
                           <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-400/10 text-rose-200">
                              <Bell size={22} />
                              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-400 px-1 text-[10px] font-black text-[#241210]">{messageAlert.count > 9 ? "9+" : messageAlert.count}</span>
                           </div>
                           <div>
                              <p className="font-bold text-rose-100">
                                 {messageAlert.count === 1 ? "You have a new message from the admin" : `You have ${messageAlert.count} new messages from the admin`}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-rose-100/65">
                                 {alertTicket ? `New reply in “${alertTicket.subject}”. Open the conversation to read it.` : "A support conversation has a new reply. Open your inbox to read it."}
                              </p>
                           </div>
                        </div>
                        <div className="relative flex shrink-0 items-center gap-2">
                           {alertTicket && (
                              <button onClick={() => void openTicket(alertTicket._id)} className="inline-flex items-center gap-2 rounded-xl bg-rose-300 px-4 py-2.5 text-xs font-black text-[#2b1513] transition hover:bg-rose-200">
                                 Read message <ArrowUpRight size={15} />
                              </button>
                           )}
                           <button onClick={() => setMessageAlert(null)} aria-label="Dismiss message alert" className="rounded-lg p-2 text-rose-100/60 transition hover:bg-white/10 hover:text-white"><X size={17} /></button>
                        </div>
                     </div>
                  </motion.section>
               )}
            </AnimatePresence>

            <AnimatePresence>
               {error && (
                  <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center justify-between gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
                     <span className="flex items-center gap-2"><AlertCircle size={17} /> {error}</span>
                     <button onClick={() => setError("")} aria-label="Dismiss error"><X size={17} /></button>
                  </motion.div>
               )}
               {notice && (
                  <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-200">
                     <span className="flex items-center gap-2"><CircleCheck size={17} /> {notice}</span>
                     <button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={17} /></button>
                  </motion.div>
               )}
            </AnimatePresence>

            <motion.section
               initial={{ opacity: 0, y: 18 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.55 }}
               className="relative overflow-hidden rounded-[28px] border border-[#68492f] bg-gradient-to-br from-[#4a3020] via-[#302116] to-[#1f1712] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.22)] sm:p-8"
            >
               <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border-[42px] border-[#e5bd88]/[0.07]" />
               <div className="pointer-events-none absolute bottom-[-100px] right-[18%] h-56 w-56 rounded-full bg-[#c58b55]/10 blur-[80px]" />
               <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
                  <div className="max-w-2xl">
                     <span className="inline-flex items-center gap-2 rounded-full border border-[#e5bd88]/25 bg-[#e5bd88]/10 px-3 py-1.5 text-[10px] font-black tracking-[0.18em] text-[#e5bd88]">
                        <ShieldCheck size={14} /> FACTORIALCUBE CLIENT CARE
                     </span>
                     <h2 className="mt-5 text-2xl font-black leading-tight sm:text-4xl">Your work matters.<br /><span className="bg-gradient-to-r from-[#e5bd88] to-[#c58b55] bg-clip-text text-transparent">We are here to help.</span></h2>
                     <p className="mt-4 max-w-xl text-sm leading-7 text-[#cbb8a6]">
                        Create a ticket and keep every reply in one conversation. When our admin team responds, a message alert and unread count will appear here.
                     </p>
                     <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#d3b99e]">
                        <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Secure client conversation</span>
                        <span className="inline-flex items-center gap-2"><RefreshCw size={13} /> Inbox checks every 15 seconds</span>
                     </div>
                  </div>
                  <motion.div animate={{ y: [0, -7, 0], rotate: [0, 2, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="relative mx-auto flex h-36 w-36 shrink-0 items-center justify-center rounded-[30px] border border-[#e5bd88]/20 bg-[#17120f]/30 shadow-[0_0_70px_rgba(197,139,85,0.12)] lg:mr-5 lg:h-44 lg:w-44">
                     <div className="absolute inset-3 rounded-[24px] border border-dashed border-[#e5bd88]/20" />
                     <Headset size={65} strokeWidth={1.15} className="text-[#e5bd88]" />
                     <motion.span animate={{ scale: [1, 1.18, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 2.4, repeat: Infinity }} className="absolute right-5 top-5 h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
                     <Sparkles size={19} className="absolute bottom-5 left-5 text-[#e5bd88]/70" />
                  </motion.div>
               </div>
            </motion.section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
               {[
                  { label: "Open Tickets", value: openCount, icon: Clock3, tone: "amber", note: "Waiting for support" },
                  { label: "In Progress", value: progressCount, icon: CircleDot, tone: "sky", note: "Being handled by our team" },
                  { label: "Resolved", value: resolvedCount, icon: CheckCircle2, tone: "emerald", note: "Completed conversations" },
                  { label: "New Messages", value: unreadTotal, icon: MessageSquareText, tone: "rose", note: unreadTotal ? `${unreadTicketCount} conversation${unreadTicketCount === 1 ? "" : "s"} need your attention` : "You are all caught up" },
               ].map((stat, index) => {
                  const tones: Record<string, string> = {
                     amber: "bg-amber-400/10 text-amber-300 border-amber-400/15",
                     sky: "bg-sky-400/10 text-sky-300 border-sky-400/15",
                     emerald: "bg-emerald-400/10 text-emerald-300 border-emerald-400/15",
                     rose: "bg-rose-400/10 text-rose-200 border-rose-400/15",
                  };
                  return (
                     <motion.div key={stat.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07 }} whileHover={{ y: -4 }} className={`rounded-2xl border bg-[#211914]/90 p-5 shadow-lg shadow-black/10 ${stat.tone === "rose" && unreadTotal > 0 ? "border-rose-400/30" : "border-[#38291f]"}`}>
                        <div className="flex items-start justify-between">
                           <div>
                              <p className="text-sm text-[#a99584]">{stat.label}</p>
                              <p className="mt-3 text-3xl font-black tabular-nums">{stat.value}</p>
                              <p className="mt-2 text-[11px] text-[#806d5e]">{stat.note}</p>
                           </div>
                           <div className={`rounded-xl border p-3 ${tones[stat.tone]}`}><stat.icon size={22} /></div>
                        </div>
                     </motion.div>
                  );
               })}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914]/95 shadow-xl shadow-black/10">
               <div className="space-y-4 border-b border-[#38291f] p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                     <div>
                        <div className="flex items-center gap-2">
                           <Inbox size={18} className="text-[#c58b55]" />
                           <h2 className="font-bold">Your Support Inbox</h2>
                        </div>
                        <p className="mt-1 text-xs text-[#8e7968]">Every ticket is a conversation with our team.</p>
                     </div>
                     <div className="flex items-center gap-2 text-[11px] text-[#806d5e]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> Auto-checking for replies
                     </div>
                  </div>
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                     <div className="relative w-full lg:max-w-sm">
                        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#806d5e]" />
                        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tickets, subjects or categories..." className="w-full rounded-xl border border-[#49372b] bg-[#17120f] py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-[#705e50] focus:border-[#c58b55]" />
                     </div>
                     <div className="flex gap-2 overflow-x-auto pb-1">
                        {(["All", "Open", "In Progress", "Waiting for You", "Resolved", "Closed"] as TicketFilter[]).map((item) => (
                           <button key={item} onClick={() => setFilter(item)} className={`shrink-0 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition ${filter === item ? "bg-[#c58b55] text-[#211914] shadow-md shadow-[#c58b55]/10" : "border border-[#49372b] bg-[#17120f] text-[#a99584] hover:border-[#986b45] hover:text-[#e5bd88]"}`}>
                              {item}
                           </button>
                        ))}
                     </div>
                  </div>
               </div>

               <div className="divide-y divide-[#38291f]">
                  {loading ? (
                     <div className="flex flex-col items-center p-14 text-center text-sm text-[#a99584]">
                        <RefreshCw size={22} className="mb-3 animate-spin text-[#c58b55]" />
                        Loading your support inbox...
                     </div>
                  ) : filteredTickets.length ? filteredTickets.map((ticket, index) => {
                     const unread = unreadByTicket[ticket._id] ?? 0;
                     const status = statusLabel(ticket.status);
                     const latest = getLatestMessage(ticket);
                     return (
                        <motion.article key={ticket._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.025, 0.2) }} className={`group flex flex-col justify-between gap-4 p-5 transition sm:flex-row sm:items-center sm:p-6 ${unread > 0 ? "bg-rose-400/[0.035] hover:bg-rose-400/[0.06]" : "hover:bg-[#302219]/35"}`}>
                           <div className="flex min-w-0 gap-4">
                              <div className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${unread > 0 ? "border-rose-400/20 bg-rose-400/10 text-rose-200" : "border-[#c58b55]/15 bg-[#c58b55]/10 text-[#e5bd88]"}`}>
                                 <Ticket size={21} />
                                 {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-400 px-1 text-[10px] font-black text-[#241210]">{unread > 9 ? "9+" : unread}</span>}
                              </div>
                              <div className="min-w-0 flex-1">
                                 <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="truncate text-sm font-bold text-[#f5e9dc]">{ticket.subject}</h3>
                                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClasses(ticket.status)}`}>{status}</span>
                                    {unread > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/20 bg-rose-400/10 px-2.5 py-1 text-[10px] font-black text-rose-200"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> New message{unread > 1 ? `s · ${unread}` : ""}</span>}
                                 </div>
                                 <p className="mt-1 text-[11px] text-[#8e7968]">{ticket.ticketNumber} <span className="px-1">·</span> {String(ticket.category || "general").replace(/_/g, " ")}</p>
                                 {latest?.message && (
                                    <p className={`mt-2 max-w-2xl truncate text-xs ${unread > 0 ? "font-semibold text-rose-100/85" : "text-[#a99584]"}`}>
                                       {getMessageRole(latest) === "admin" ? "Support: " : "You: "}{latest.message}
                                    </p>
                                 )}
                                 <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#806d5e]">
                                    <span className="inline-flex items-center gap-1.5"><CalendarDays size={12} /> Created {formatDate(ticket.createdAt)}</span>
                                    <span className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${priorityClasses(ticket.priority)}`}>{priorityLabel(ticket.priority)} priority</span>
                                    <span className="inline-flex items-center gap-1.5"><MessageCircle size={12} /> {unread > 0 ? `${unread} unread` : "Conversation"}</span>
                                    <span className="inline-flex items-center gap-1.5"><Clock3 size={12} /> {formatRelative(ticket.lastMessageAt || ticket.createdAt)}</span>
                                 </div>
                              </div>
                           </div>
                           <button onClick={() => void openTicket(ticket._id)} disabled={detailLoading} className={`flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition ${unread > 0 ? "border-rose-300/30 bg-rose-300/10 text-rose-100 hover:bg-rose-300/20" : "border-[#49372b] text-[#e5bd88] hover:border-[#c58b55]/60 hover:bg-[#c58b55]/10"}`}>
                              {unread > 0 ? "Read reply" : "Open conversation"} <ChevronRight size={15} />
                           </button>
                        </motion.article>
                     );
                  }) : (
                     <div className="p-12 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#49372b] bg-[#17120f] text-[#806d5e]"><Ticket size={28} /></div>
                        <p className="mt-4 font-bold">{tickets.length ? "No matching tickets" : "Your inbox is clear"}</p>
                        <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#8e7968]">{tickets.length ? "Try another search or status filter." : "Create a support ticket and your conversation will appear here."}</p>
                        {!tickets.length && <button onClick={() => setShowCreateModal(true)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#c58b55] px-4 py-2.5 text-xs font-black text-[#211914]"><Plus size={15} /> Create your first ticket</button>}
                     </div>
                  )}
               </div>
               <div className="flex flex-col gap-2 border-t border-[#38291f] px-5 py-4 text-[11px] text-[#806d5e] sm:flex-row sm:items-center sm:justify-between">
                  <span>Showing {filteredTickets.length} of {tickets.length} recent conversations</span>
                  <span>New admin replies are checked automatically every 15 seconds</span>
               </div>
            </section>

            <section>
               <div className="mb-4 flex items-end justify-between gap-3">
                  <div>
                     <h2 className="font-bold">Start with a category</h2>
                     <p className="mt-1 text-xs text-[#8e7968]">Choose what your request is about.</p>
                  </div>
               </div>
               <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {categoryOptions.map((item, index) => (
                     <motion.button key={item.value} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} whileHover={{ y: -4 }} onClick={() => { setCategory(item.value); setShowCreateModal(true); }} className="group rounded-2xl border border-[#38291f] bg-[#211914]/90 p-5 text-left transition hover:border-[#94643e] hover:bg-[#2a2019]">
                        <div className="flex items-center justify-between">
                           <span className="rounded-xl bg-[#c58b55]/10 p-3 text-[#e5bd88]"><item.icon size={20} /></span>
                           <ArrowUpRight size={16} className="text-[#705e50] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#e5bd88]" />
                        </div>
                        <h3 className="mt-4 text-sm font-bold">{item.label}</h3>
                        <p className="mt-1 text-xs leading-5 text-[#8e7968]">{item.detail}</p>
                     </motion.button>
                  ))}
               </div>
            </section>

            <footer className="flex flex-col items-center justify-center gap-2 pb-3 pt-1 text-center text-[11px] text-[#705e50]">
               <div className="flex items-center gap-2"><LifeBuoy size={14} className="text-[#c58b55]" /> FactorialCube Client Support</div>
               <span>Conversations stay connected to your support tickets.</span>
            </footer>
         </div>

         <AnimatePresence>
            {showCreateModal && (
               <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreateModal(false); }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
                  <motion.div initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#68492f] bg-[#211914] p-5 shadow-2xl sm:p-7">
                     <div className="flex items-start justify-between gap-3">
                        <div>
                           <span className="text-[10px] font-black tracking-[0.18em] text-[#c58b55]">CLIENT CARE</span>
                           <h2 className="mt-2 text-xl font-black">Create a support ticket</h2>
                           <p className="mt-1 text-xs text-[#8e7968]">Share the details so our team can help you faster.</p>
                        </div>
                        <button onClick={() => setShowCreateModal(false)} aria-label="Close" className="rounded-xl border border-[#49372b] p-2 text-[#a99584] transition hover:bg-[#49372b]"><X size={18} /></button>
                     </div>
                     <form onSubmit={createTicket} className="mt-6 space-y-4">
                        <div>
                           <label className="mb-2 block text-xs font-semibold text-[#cbb8a6]">Subject *</label>
                           <input required minLength={3} maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Example: Need an update on my website project" className="w-full rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm outline-none transition placeholder:text-[#705e50] focus:border-[#c58b55]" />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                           <div>
                              <label className="mb-2 block text-xs font-semibold text-[#cbb8a6]">Category</label>
                              <select value={category} onChange={(event) => setCategory(event.target.value)} className="w-full rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm outline-none focus:border-[#c58b55]">
                                 {categoryOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                              </select>
                           </div>
                           <div>
                              <label className="mb-2 block text-xs font-semibold text-[#cbb8a6]">Priority</label>
                              <select value={priority} onChange={(event) => setPriority(event.target.value)} className="w-full rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm outline-none focus:border-[#c58b55]">
                                 {priorityOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                              </select>
                           </div>
                        </div>
                        <div>
                           <label className="mb-2 block text-xs font-semibold text-[#cbb8a6]">Describe your request *</label>
                           <textarea required minLength={5} maxLength={5000} rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell us what happened, what you need, and any useful details..." className="w-full resize-y rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-[#705e50] focus:border-[#c58b55]" />
                           <p className="mt-1 text-right text-[10px] text-[#705e50]">{description.length}/5000</p>
                        </div>
                        <div className="flex items-start gap-2 rounded-xl border border-[#49372b] bg-[#17120f] p-3 text-xs leading-5 text-[#8e7968]">
                           <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#c58b55]" /> Your request and all replies will be saved in your client support inbox.
                        </div>
                        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                           <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-xl border border-[#49372b] px-5 py-3 text-sm font-semibold text-[#bba997] transition hover:bg-[#302219]">Cancel</button>
                           <button type="submit" disabled={submitting || !subject.trim() || !description.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-black text-[#211914] transition hover:bg-[#e5bd88] disabled:cursor-not-allowed disabled:opacity-50">
                              {submitting ? <RefreshCw size={16} className="animate-spin" /> : <Plus size={17} />}
                              {submitting ? "Creating ticket..." : "Create ticket"}
                           </button>
                        </div>
                     </form>
                  </motion.div>
               </motion.div>
            )}
         </AnimatePresence>

         <AnimatePresence>
            {selectedTicket && (
               <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) closeTicket(); }} className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-5">
                  <motion.div initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#68492f] bg-[#1d1713] shadow-2xl">
                     <div className="flex items-start justify-between gap-3 border-b border-[#38291f] bg-gradient-to-r from-[#302116] to-[#211914] p-5 sm:p-6">
                        <div className="min-w-0">
                           <p className="text-[10px] font-black tracking-[0.16em] text-[#c58b55]">{selectedTicket.ticketNumber}</p>
                           <h2 className="mt-2 truncate text-lg font-black sm:text-xl">{selectedTicket.subject}</h2>
                           <p className="mt-1 text-xs text-[#8e7968]">{String(selectedTicket.category || "general").replace(/_/g, " ")} <span className="px-1">·</span> Created {formatDate(selectedTicket.createdAt)}</p>
                           <div className="mt-3 flex flex-wrap gap-2">
                              <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClasses(selectedTicket.status)}`}>{statusLabel(selectedTicket.status)}</span>
                              <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${priorityClasses(selectedTicket.priority)}`}>{priorityLabel(selectedTicket.priority)} priority</span>
                           </div>
                        </div>
                        <button onClick={closeTicket} aria-label="Close conversation" className="rounded-xl border border-[#49372b] p-2 text-[#a99584] transition hover:bg-[#49372b]"><X size={19} /></button>
                     </div>

                     <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                        <div className="rounded-2xl border border-[#49372b] bg-[#17120f] p-4">
                           <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#e5bd88]"><UserRound size={14} /> Original request</p>
                           <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#cbb8a6]">{selectedTicket.description}</p>
                        </div>
                        <div>
                           <div className="mb-4 flex items-center justify-between gap-3">
                              <div>
                                 <h3 className="flex items-center gap-2 text-sm font-bold"><MessageCircle size={16} className="text-[#c58b55]" /> Conversation</h3>
                                 <p className="mt-1 text-[11px] text-[#806d5e]">Messages from you and FactorialCube Support</p>
                              </div>
                              <span className="rounded-full border border-[#49372b] px-2.5 py-1 text-[10px] text-[#a99584]">{selectedTicket.messages?.length ?? 0} messages</span>
                           </div>
                           <div className="space-y-4">
                              {(selectedTicket.messages ?? []).length === 0 ? (
                                 <div className="rounded-xl border border-dashed border-[#49372b] p-6 text-center text-xs text-[#806d5e]">No replies yet. Our team will respond here.</div>
                              ) : (selectedTicket.messages ?? []).map((item, index) => {
                                 const fromAdmin = getMessageRole(item) === "admin";
                                 return (
                                    <motion.div key={messageIdentity(item) || index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex ${fromAdmin ? "justify-start" : "justify-end"}`}>
                                       <div className={`flex max-w-[92%] gap-2.5 sm:max-w-[82%] ${fromAdmin ? "flex-row" : "flex-row-reverse"}`}>
                                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${fromAdmin ? "bg-sky-400/10 text-sky-300" : "bg-[#c58b55]/15 text-[#e5bd88]"}`}>
                                             {fromAdmin ? <Headset size={16} /> : <UserRound size={16} />}
                                          </div>
                                          <div className={`min-w-0 rounded-2xl border px-4 py-3 ${fromAdmin ? "rounded-tl-sm border-sky-400/15 bg-[#1d2428]" : "rounded-tr-sm border-[#755035]/30 bg-[#302219]"}`}>
                                             <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                <p className={`text-[11px] font-black ${fromAdmin ? "text-sky-200" : "text-[#e5bd88]"}`}>{fromAdmin ? "FactorialCube Support" : "You"}</p>
                                                {fromAdmin && <span className="rounded-full bg-sky-400/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">ADMIN</span>}
                                                <span className="text-[9px] text-[#806d5e]">{formatDate(item.createdAt, true)}</span>
                                             </div>
                                             <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#d7c7b8]">{item.message}</p>
                                          </div>
                                       </div>
                                    </motion.div>
                                 );
                              })}
                           </div>
                        </div>
                     </div>

                     <div className="border-t border-[#38291f] bg-[#211914] p-4 sm:p-5">
                        {statusLabel(selectedTicket.status) !== "Closed" ? (
                           <div>
                              <label className="mb-2 block text-xs font-bold text-[#cbb8a6]">Reply to this conversation</label>
                              <div className="flex items-end gap-2 rounded-2xl border border-[#49372b] bg-[#17120f] p-2 focus-within:border-[#c58b55]">
                                 <textarea value={reply} onChange={(event) => setReply(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendReply(); } }} rows={1} maxLength={5000} placeholder="Write your message... (Enter to send, Shift + Enter for a new line)" className="max-h-32 min-h-11 min-w-0 flex-1 resize-y bg-transparent px-2 py-3 text-sm leading-6 text-[#f5e9dc] outline-none placeholder:text-[#705e50]" />
                                 <button onClick={() => void sendReply()} disabled={!reply.trim() || submitting} aria-label="Send reply" className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#c58b55] text-[#211914] transition hover:bg-[#e5bd88] disabled:cursor-not-allowed disabled:opacity-40">
                                    {submitting ? <RefreshCw size={17} className="animate-spin" /> : <Send size={17} />}
                                 </button>
                              </div>
                              <p className="mt-2 text-[10px] text-[#705e50]">Your reply will be added to ticket {selectedTicket.ticketNumber}.</p>
                           </div>
                        ) : (
                           <div className="flex items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/5 p-3 text-xs text-emerald-200"><CheckCircle2 size={16} /> This ticket is closed. Create a new ticket if you need further assistance.</div>
                        )}
                     </div>
                  </motion.div>
               </motion.div>
            )}
         </AnimatePresence>

         <AnimatePresence>
            {detailLoading && !selectedTicket && (
               <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-sm">
                  <div className="flex items-center gap-3 rounded-2xl border border-[#68492f] bg-[#211914] px-5 py-4 text-sm text-[#e5bd88]"><RefreshCw size={18} className="animate-spin" /> Opening conversation...</div>
               </motion.div>
            )}
         </AnimatePresence>
      </div>
   );
}
