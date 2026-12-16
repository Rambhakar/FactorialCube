
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
   Search,
   FolderKanban,
   CalendarDays,
   Clock3,
   CheckCircle2,
   AlertCircle,
   Eye,
   X,
   Target,
   Layers,
   Globe,
   ArrowUpRight,
   ChevronRight,
   RefreshCw,
   Code2,
   Palette,
   Loader2,
   AlertTriangle,
   IndianRupee,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import api from "../../services/api";

/* ==========================================
   TYPES
========================================== */

type ProjectStatus =
   | "pending"
   | "planning"
   | "in-progress"
   | "on-hold"
   | "completed"
   | "cancelled";

interface Project {
   _id: string;
   name: string;
   description?: string;
   category?: string;
   status: ProjectStatus;
   priority?: "low" | "medium" | "high" | "urgent";
   progress?: number;
   budget?: number;
   currency?: string;
   startDate?: string;
   deadline?: string;
   technologies?: string[];
   liveUrl?: string;
   repositoryUrl?: string;
   createdAt?: string;
   updatedAt?: string;
}

interface ProjectsResponse {
   success?: boolean;
   message?: string;
   data?: {
      projects?: Project[];
      pagination?: {
         page?: number;
         limit?: number;
         total?: number;
         totalPages?: number;
      };
   };
}

/* ==========================================
   CONSTANTS
========================================== */

const filters = [
   { label: "All", value: "all" },
   { label: "Pending", value: "pending" },
   { label: "Planning", value: "planning" },
   { label: "In Progress", value: "in-progress" },
   { label: "On Hold", value: "on-hold" },
   { label: "Completed", value: "completed" },
   { label: "Cancelled", value: "cancelled" },
];

const inputClass =
   "w-full rounded-xl border border-[#49372b] bg-[#211914] px-4 py-3 text-sm text-[#f5e9dc] outline-none placeholder:text-[#806d5e] focus:border-[#c58b55]";

const statusLabels: Record<ProjectStatus, string> = {
   pending: "Pending",
   planning: "Planning",
   "in-progress": "In Progress",
   "on-hold": "On Hold",
   completed: "Completed",
   cancelled: "Cancelled",
};

const statusStyles: Record<ProjectStatus, string> = {
   pending: "bg-amber-500/10 text-amber-400",
   planning: "bg-blue-500/10 text-blue-400",
   "in-progress": "bg-purple-500/10 text-purple-400",
   "on-hold": "bg-orange-500/10 text-orange-400",
   completed: "bg-emerald-500/10 text-emerald-400",
   cancelled: "bg-red-500/10 text-red-400",
};

/* ==========================================
   HELPERS
========================================== */

function formatDate(date?: string) {
   if (!date) return "Not specified";

   const parsed = new Date(date);

   if (Number.isNaN(parsed.getTime())) return "Not specified";

   return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function formatCurrency(amount?: number, currency = "INR") {
   if (amount === undefined || amount === null) {
      return "Not specified";
   }

   try {
      return new Intl.NumberFormat("en-IN", {
         style: "currency",
         currency,
         maximumFractionDigits: 0,
      }).format(amount);
   } catch {
      return `₹${amount.toLocaleString("en-IN")}`;
   }
}

function getProjectIcon(category?: string): LucideIcon {
   const value = category?.toLowerCase() || "";

   if (value.includes("design") || value.includes("ui")) {
      return Palette;
   }

   if (value.includes("ecommerce") || value.includes("e-commerce")) {
      return Layers;
   }

   if (value.includes("website") || value.includes("web")) {
      return Globe;
   }

   return FolderKanban;
}

/* ==========================================
   PROJECT DETAILS MODAL
========================================== */

function ProjectDetails({
   project,
   onClose,
}: {
   project: Project;
   onClose: () => void;
}) {
   const Icon = getProjectIcon(project.category);

   const progress = Math.min(
      100,
      Math.max(0, project.progress ?? 0)
   );

   return (
      <div
         className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-5"
         onClick={onClose}
      >
         <div
            className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#49372b] bg-[#211914] text-[#f5e9dc] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
         >
            {/* Modal Header */}

            <div className="relative border-b border-[#49372b] bg-gradient-to-r from-[#382719] to-[#211914] p-5 sm:p-7">

               <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close project details"
                  className="absolute right-4 top-4 rounded-lg bg-black/20 p-2 text-[#cbb8a6] transition hover:bg-black/40 hover:text-white"
               >
                  <X size={20} />
               </button>

               <div className="flex items-center gap-4 pr-10">

                  <div className="rounded-2xl bg-[#c58b55]/15 p-4 text-[#e5bd88]">
                     <Icon size={28} />
                  </div>

                  <div className="min-w-0">
                     <p className="text-xs uppercase tracking-widest text-[#c58b55]">
                        {project.category || "Project"}
                     </p>

                     <h2 className="mt-1 break-words text-xl font-bold sm:text-2xl">
                        {project.name}
                     </h2>

                     <span
                        className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[project.status]}`}
                     >
                        {statusLabels[project.status]}
                     </span>
                  </div>
               </div>

               <p className="mt-5 text-sm leading-7 text-[#cbb8a6]">
                  {project.description || "No project description has been added yet."}
               </p>
            </div>

            {/* Modal Content */}

            <div className="space-y-6 p-5 sm:p-7">

               {/* Progress */}

               <div className="rounded-xl border border-[#49372b] bg-[#17120f] p-4">

                  <div className="flex justify-between gap-3 text-sm">
                     <span className="text-[#a99584]">
                        Overall Progress
                     </span>

                     <strong className="text-[#e5bd88]">
                        {progress}%
                     </strong>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#49372b]">
                     <div
                        className="h-full rounded-full bg-[#c58b55] transition-all duration-700"
                        style={{ width: `${progress}%` }}
                     />
                  </div>
               </div>

               {/* Project Information */}

               <div>
                  <h3 className="mb-4 font-bold">
                     Project Information
                  </h3>

                  <div className="grid gap-3 sm:grid-cols-2">

                     <InfoItem
                        label="Start Date"
                        value={formatDate(project.startDate)}
                        icon={CalendarDays}
                     />

                     <InfoItem
                        label="Deadline"
                        value={formatDate(project.deadline)}
                        icon={Clock3}
                     />

                     <InfoItem
                        label="Project Budget"
                        value={formatCurrency(project.budget, project.currency)}
                        icon={IndianRupee}
                     />

                     <InfoItem
                        label="Priority"
                        value={project.priority || "Not specified"}
                        icon={AlertCircle}
                     />

                  </div>
               </div>

               {/* Technologies */}

               <div>
                  <h3 className="mb-3 flex items-center gap-2 font-bold">
                     <Code2 size={18} className="text-[#c58b55]" />
                     Technologies
                  </h3>

                  {project.technologies?.length ? (
                     <div className="flex flex-wrap gap-2">
                        {project.technologies.map((technology) => (
                           <span
                              key={technology}
                              className="rounded-lg border border-[#49372b] bg-[#17120f] px-3 py-2 text-xs text-[#e5bd88]"
                           >
                              {technology}
                           </span>
                        ))}
                     </div>
                  ) : (
                     <p className="text-sm text-[#806d5e]">
                        Technologies have not been added yet.
                     </p>
                  )}
               </div>

               {/* Project Links */}

               {(project.liveUrl || project.repositoryUrl) && (
                  <div className="flex flex-wrap gap-3 border-t border-[#49372b] pt-5">

                     {project.liveUrl && (
                        <a
                           href={project.liveUrl}
                           target="_blank"
                           rel="noreferrer"
                           className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] transition hover:bg-[#e5bd88]"
                        >
                           Visit Live Project
                           <ArrowUpRight size={16} />
                        </a>
                     )}

                     {project.repositoryUrl && (
                        <a
                           href={project.repositoryUrl}
                           target="_blank"
                           rel="noreferrer"
                           className="flex items-center gap-2 rounded-xl border border-[#60432d] px-5 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-[#302219]"
                        >
                           Repository
                           <ArrowUpRight size={16} />
                        </a>
                     )}

                  </div>
               )}
            </div>
         </div>
      </div>
   );
}

/* ==========================================
   INFORMATION ITEM
========================================== */

function InfoItem({
   label,
   value,
   icon: Icon,
}: {
   label: string;
   value: string;
   icon: LucideIcon;
}) {
   return (
      <div className="rounded-xl border border-[#49372b] bg-[#17120f] p-4">
         <div className="flex items-center gap-2 text-[#8e7968]">
            <Icon size={15} />
            <span className="text-xs">{label}</span>
         </div>

         <p className="mt-2 break-words text-sm font-semibold text-[#f5e9dc]">
            {value}
         </p>
      </div>
   );
}

/* ==========================================
   MAIN CLIENT PROJECTS PAGE
========================================== */

export default function ClientProjects() {
   const [projects, setProjects] = useState<Project[]>([]);
   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("all");
   const [selectedProject, setSelectedProject] = useState<Project | null>(null);

   const [loading, setLoading] = useState(true);
   const [refreshing, setRefreshing] = useState(false);
   const [error, setError] = useState("");

   /* ======================================
      FETCH CLIENT PROJECTS
   ====================================== */

   const fetchProjects = useCallback(async (showRefresh = false) => {
      try {
         if (showRefresh) {
            setRefreshing(true);
         } else {
            setLoading(true);
         }

         setError("");

         const response = await api.get<ProjectsResponse>(
            "/client/projects?page=1&limit=100"
         );

         const receivedProjects = response.data?.projects;

         setProjects(
            Array.isArray(receivedProjects)
               ? receivedProjects
               : []
         );

      } catch (err: unknown) {
         const message =
            err instanceof Error
               ? err.message
               : "Unable to load your projects.";

         setError(message);

      } finally {
         setLoading(false);
         setRefreshing(false);
      }
   }, []);

   useEffect(() => {
      void fetchProjects();
   }, [fetchProjects]);

   /* ======================================
      SEARCH AND FILTER
   ====================================== */

   const filteredProjects = useMemo(() => {
      return projects.filter((project) => {
         const searchValue = search.toLowerCase().trim();

         const matchesSearch =
            project.name.toLowerCase().includes(searchValue) ||
            (project.category || "").toLowerCase().includes(searchValue) ||
            (project.description || "").toLowerCase().includes(searchValue);

         const matchesFilter =
            filter === "all" || project.status === filter;

         return matchesSearch && matchesFilter;
      });
   }, [projects, search, filter]);

   /* ======================================
      REAL PROJECT STATISTICS
   ====================================== */

   const total = projects.length;

   const completed = projects.filter(
      (project) => project.status === "completed"
   ).length;

   const inProgress = projects.filter(
      (project) => project.status === "in-progress"
   ).length;

   const pending = projects.filter(
      (project) =>
         project.status === "pending" ||
         project.status === "planning"
   ).length;

   const stats = [
      {
         label: "Total Projects",
         value: total,
         icon: FolderKanban,
         color: "text-blue-400",
         bg: "bg-blue-400/10",
      },
      {
         label: "In Progress",
         value: inProgress,
         icon: Clock3,
         color: "text-amber-400",
         bg: "bg-amber-400/10",
      },
      {
         label: "Pending / Planning",
         value: pending,
         icon: AlertCircle,
         color: "text-purple-400",
         bg: "bg-purple-400/10",
      },
      {
         label: "Completed",
         value: completed,
         icon: CheckCircle2,
         color: "text-emerald-400",
         bg: "bg-emerald-400/10",
      },
   ];

   /* ======================================
      LOADING SCREEN
   ====================================== */

   if (loading) {
      return (
         <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#17120f] text-[#f5e9dc]">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#60432d] bg-[#211914]">
               <Loader2
                  size={30}
                  className="animate-spin text-[#c58b55]"
               />
            </div>

            <h2 className="mt-5 text-lg font-bold">
               Loading Your Projects
            </h2>

            <p className="mt-2 text-sm text-[#8e7968]">
               Fetching your latest project information...
            </p>

         </div>
      );
   }

   /* ======================================
      MAIN UI
   ====================================== */

   return (
      <div className="min-h-screen space-y-7 bg-transparent p-4 text-[#f5e9dc] sm:p-6 lg:p-8">

         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div>
               <p className="mb-2 text-xs font-semibold uppercase tracking-[3px] text-[#c58b55]">
                  Project Workspace
               </p>

               <h1 className="text-2xl font-bold sm:text-3xl">
                  My Projects
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  Track your project progress, deadlines and delivery.
               </p>
            </div>

            <button
               type="button"
               onClick={() => void fetchProjects(true)}
               disabled={refreshing}
               className="flex items-center justify-center gap-2 rounded-xl border border-[#49372b] bg-[#211914] px-5 py-3 text-sm font-semibold text-[#e5bd88] transition hover:border-[#c58b55] hover:bg-[#302219] disabled:cursor-not-allowed disabled:opacity-60"
            >
               <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
               />
               {refreshing ? "Refreshing..." : "Refresh Projects"}
            </button>

         </div>

         {/* API ERROR */}

         {error && (
            <div className="flex flex-col gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">

               <div className="flex items-start gap-3">
                  <AlertTriangle
                     size={21}
                     className="mt-0.5 shrink-0 text-red-400"
                  />

                  <div>
                     <h3 className="font-bold text-red-300">
                        Unable to load projects
                     </h3>

                     <p className="mt-1 text-sm text-red-200/80">
                        {error}
                     </p>
                  </div>
               </div>

               <button
                  type="button"
                  onClick={() => void fetchProjects()}
                  className="rounded-xl border border-red-400/30 px-4 py-2 text-sm font-semibold text-red-200 hover:bg-red-500/10"
               >
                  Try Again
               </button>

            </div>
         )}

         {/* STATISTICS */}

         <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">

            {stats.map((stat, index) => (
               <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07 }}
                  className="rounded-2xl border border-[#38291f] bg-[#211914] p-5"
               >
                  <div className="flex items-center justify-between">

                     <div>
                        <p className="text-sm text-[#a99584]">
                           {stat.label}
                        </p>

                        <h2 className="mt-2 text-3xl font-black">
                           {stat.value}
                        </h2>
                     </div>

                     <div className={`rounded-xl p-3 ${stat.bg}`}>
                        <stat.icon
                           size={23}
                           className={stat.color}
                        />
                     </div>

                  </div>
               </motion.div>
            ))}

         </div>

         {/* SEARCH AND FILTERS */}

         <div className="space-y-4 rounded-2xl border border-[#38291f] bg-[#211914] p-4 sm:flex sm:items-center sm:justify-between sm:space-y-0">

            <div className="relative w-full sm:max-w-sm">
               <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8e7968]"
                  size={18}
               />

               <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search your projects..."
                  className={`${inputClass} pl-11`}
               />
            </div>

            <div className="flex flex-wrap gap-2">
               {filters.map((item) => (
                  <button
                     key={item.value}
                     type="button"
                     onClick={() => setFilter(item.value)}
                     className={`rounded-xl px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${filter === item.value
                           ? "bg-[#c58b55] text-[#211914]"
                           : "border border-[#49372b] text-[#bba997] hover:bg-[#302219]"
                        }`}
                  >
                     {item.label}
                  </button>
               ))}
            </div>

         </div>

         {/* PROJECT LIST */}

         {filteredProjects.length === 0 ? (

            <div className="rounded-2xl border border-[#38291f] bg-[#211914] py-16 text-center">

               <FolderKanban
                  size={42}
                  className="mx-auto mb-3 text-[#c58b55]"
               />

               <h3 className="font-bold">
                  {projects.length === 0
                     ? "No projects assigned yet"
                     : "No projects found"}
               </h3>

               <p className="mt-2 text-sm text-[#a99584]">
                  {projects.length === 0
                     ? "Your assigned projects will appear here once the team adds them."
                     : "Try a different search or status filter."}
               </p>

               {projects.length === 0 && (
                  <button
                     type="button"
                     onClick={() => void fetchProjects(true)}
                     className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] transition hover:bg-[#e5bd88]"
                  >
                     <RefreshCw size={16} />
                     Refresh
                  </button>
               )}

            </div>

         ) : (

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

               {filteredProjects.map((project, index) => {
                  const Icon = getProjectIcon(project.category);

                  const progress = Math.min(
                     100,
                     Math.max(0, project.progress ?? 0)
                  );

                  return (
                     <motion.div
                        key={project._id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.06 }}
                        className="overflow-hidden rounded-2xl border border-[#38291f] bg-[#211914] transition hover:border-[#8a6040]"
                     >

                        {/* PROJECT CARD HEADER */}

                        <div className="flex items-start justify-between gap-4 border-b border-[#38291f] p-5 sm:p-6">

                           <div className="flex min-w-0 gap-4">

                              <div className="shrink-0 rounded-xl bg-[#c58b55]/10 p-3 text-[#e5bd88]">
                                 <Icon size={25} />
                              </div>

                              <div className="min-w-0">

                                 <p className="text-xs font-semibold uppercase tracking-wider text-[#c58b55]">
                                    {project.category || "Project"}
                                 </p>

                                 <h3 className="mt-2 break-words text-base font-bold sm:text-lg">
                                    {project.name}
                                 </h3>

                                 <p className="mt-1 text-xs text-[#8e7968]">
                                    Project ID: {project._id.slice(-8).toUpperCase()}
                                 </p>

                              </div>
                           </div>

                           <span
                              className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-semibold sm:text-xs ${statusStyles[project.status]}`}
                           >
                              {statusLabels[project.status]}
                           </span>

                        </div>

                        {/* PROJECT CARD BODY */}

                        <div className="space-y-5 p-5 sm:p-6">

                           <p className="line-clamp-2 text-sm leading-6 text-[#a99584]">
                              {project.description || "No project description available."}
                           </p>

                           {/* PROGRESS */}

                           <div>

                              <div className="flex justify-between text-sm">
                                 <span className="text-[#a99584]">
                                    Overall Progress
                                 </span>

                                 <span className="font-bold text-[#e5bd88]">
                                    {progress}%
                                 </span>
                              </div>

                              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#49372b]">

                                 <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    transition={{ duration: 0.8 }}
                                    className="h-full rounded-full bg-gradient-to-r from-[#a66a3f] to-[#e5bd88]"
                                 />

                              </div>

                           </div>

                           {/* PROJECT DETAILS */}

                           <div className="grid grid-cols-2 gap-3">

                              <div className="rounded-xl bg-[#17120f] p-3">
                                 <p className="text-xs text-[#806d5e]">
                                    Start Date
                                 </p>

                                 <p className="mt-1 text-sm font-bold">
                                    {formatDate(project.startDate)}
                                 </p>
                              </div>

                              <div className="rounded-xl bg-[#17120f] p-3">
                                 <p className="text-xs text-[#806d5e]">
                                    Deadline
                                 </p>

                                 <p className="mt-1 text-sm font-bold">
                                    {formatDate(project.deadline)}
                                 </p>
                              </div>

                           </div>

                           {/* TECHNOLOGY PREVIEW */}

                           {project.technologies?.length ? (
                              <div className="flex flex-wrap gap-2">
                                 {project.technologies.slice(0, 4).map((tech) => (
                                    <span
                                       key={tech}
                                       className="rounded-lg border border-[#49372b] bg-[#17120f] px-2.5 py-1.5 text-[11px] text-[#cbb8a6]"
                                    >
                                       {tech}
                                    </span>
                                 ))}

                                 {project.technologies.length > 4 && (
                                    <span className="rounded-lg bg-[#302219] px-2.5 py-1.5 text-[11px] text-[#e5bd88]">
                                       +{project.technologies.length - 4} more
                                    </span>
                                 )}
                              </div>
                           ) : null}

                           {/* CARD FOOTER */}

                           <div className="flex flex-col justify-between gap-4 border-t border-[#49372b] pt-4 sm:flex-row sm:items-center">

                              <div>
                                 <p className="text-xs text-[#806d5e]">
                                    Project Budget
                                 </p>

                                 <p className="mt-1 text-sm font-bold text-[#e5bd88]">
                                    {formatCurrency(project.budget, project.currency)}
                                 </p>
                              </div>

                              <button
                                 type="button"
                                 onClick={() => setSelectedProject(project)}
                                 className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] transition hover:bg-[#e5bd88]"
                              >
                                 <Eye size={16} />
                                 View Details
                                 <ChevronRight size={16} />
                              </button>

                           </div>

                        </div>
                     </motion.div>
                  );
               })}

            </div>
         )}

         {/* SUPPORT SECTION */}

         <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#49372b] bg-[#211914] p-5 sm:flex-row sm:items-center">

            <div className="flex items-center gap-3">

               <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400">
                  <Code2 size={22} />
               </div>

               <div>
                  <h3 className="text-sm font-bold">
                     Need a project update?
                  </h3>

                  <p className="mt-1 text-xs text-[#8e7968]">
                     Contact your project team for additional information.
                  </p>
               </div>

            </div>

            <a
               href="/client/support"
               className="flex items-center justify-center gap-2 rounded-xl border border-[#49372b] px-5 py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-[#302219]"
            >
               Contact Support
               <ArrowUpRight size={16} />
            </a>

         </div>

         {/* PROJECT DETAILS MODAL */}

         {selectedProject && (
            <ProjectDetails
               project={selectedProject}
               onClose={() => setSelectedProject(null)}
            />
         )}

      </div>
   );
}
