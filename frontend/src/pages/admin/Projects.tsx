
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
   FolderKanban,
   Plus,
   Search,
   X,
   Pencil,
   Eye,
   CalendarDays,
   UserRound,
   CheckCircle2,
   Clock3,
   AlertCircle,
   Trash2,
   RefreshCw,
   Loader2,
   AlertTriangle,
   ExternalLink,
} from "lucide-react";

import adminProjectsService from "../../services/adminProjectsService";
import type {
   AdminProject,
   ProjectPayload,
   ProjectPriority,
   ProjectStatus,
} from "../../services/adminProjectsService";

import adminClientsService from "../../services/adminClientsService";
import type { AdminClient } from "../../services/adminClientsService";

const statusOptions: { value: ProjectStatus; label: string }[] = [
   { value: "pending", label: "Pending" },
   { value: "planning", label: "Planning" },
   { value: "in-progress", label: "In Progress" },
   { value: "on-hold", label: "On Hold" },
   { value: "completed", label: "Completed" },
   { value: "cancelled", label: "Cancelled" },
];

const priorityOptions: ProjectPriority[] = [
   "low",
   "medium",
   "high",
   "urgent",
];

type ProjectForm = {
   name: string;
   description: string;
   clientId: string;
   category: string;
   budget: string;
   priority: ProjectPriority;
   status: ProjectStatus;
   progress: number;
   startDate: string;
   deadline: string;
   technologies: string;
   liveUrl: string;
   repositoryUrl: string;
};

const emptyForm: ProjectForm = {
   name: "",
   description: "",
   clientId: "",
   category: "Website",
   budget: "0",
   priority: "medium",
   status: "pending",
   progress: 0,
   startDate: "",
   deadline: "",
   technologies: "",
   liveUrl: "",
   repositoryUrl: "",
};

function getClientName(client: AdminProject["client"]) {
   if (!client || typeof client === "string") return "Client";
   return `${client.firstName} ${client.lastName}`.trim();
}

function getDateInput(value?: string | null) {
   if (!value) return "";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) return "";

   return date.toISOString().slice(0, 10);
}

function formatDate(value?: string | null) {
   if (!value) return "Not set";

   const date = new Date(value);

   if (Number.isNaN(date.getTime())) return "Not set";

   return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
   });
}

function getStatusLabel(status: ProjectStatus) {
   return statusOptions.find((item) => item.value === status)?.label ?? status;
}

function getStatusClass(status: ProjectStatus) {
   const classes: Record<ProjectStatus, string> = {
      pending: "text-amber-400 bg-amber-400/10 border-amber-400/20",
      planning: "text-violet-400 bg-violet-400/10 border-violet-400/20",
      "in-progress": "text-sky-400 bg-sky-400/10 border-sky-400/20",
      "on-hold": "text-orange-400 bg-orange-400/10 border-orange-400/20",
      completed: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
      cancelled: "text-rose-400 bg-rose-400/10 border-rose-400/20",
   };

   return classes[status];
}

function getPriorityClass(priority: ProjectPriority) {
   const classes: Record<ProjectPriority, string> = {
      low: "text-slate-300 bg-slate-400/10",
      medium: "text-sky-300 bg-sky-400/10",
      high: "text-amber-300 bg-amber-400/10",
      urgent: "text-rose-300 bg-rose-400/10",
   };

   return classes[priority];
}

function projectToForm(project: AdminProject): ProjectForm {
   return {
      name: project.name,
      description: project.description ?? "",
      clientId:
         typeof project.client === "object" ? project.client._id : "",
      category: project.category ?? "Website",
      budget: String(project.budget ?? 0),
      priority: project.priority ?? "medium",
      status: project.status,
      progress: project.progress ?? 0,
      startDate: getDateInput(project.startDate),
      deadline: getDateInput(project.deadline),
      technologies: (project.technologies ?? []).join(", "),
      liveUrl: project.liveUrl ?? "",
      repositoryUrl: project.repositoryUrl ?? "",
   };
}

export default function Projects() {
   const [projects, setProjects] = useState<AdminProject[]>([]);
   const [clients, setClients] = useState<AdminClient[]>([]);

   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState("All");

   const [showForm, setShowForm] = useState(false);
   const [editing, setEditing] = useState<AdminProject | null>(null);
   const [selected, setSelected] = useState<AdminProject | null>(null);

   const [form, setForm] = useState<ProjectForm>(emptyForm);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [clientsLoading, setClientsLoading] = useState(false);
   const [deletingId, setDeletingId] = useState<string | null>(null);

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   const fetchProjects = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const result = await adminProjectsService.getProjects({
            search,
            status:
               filter === "All" ? undefined : (filter as ProjectStatus),
            page: 1,
            limit: 100,
         });

         setProjects(result.projects ?? []);
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Projects load nahi ho paaye."
         );
      } finally {
         setLoading(false);
      }
   }, [search, filter]);

   const fetchClients = useCallback(async () => {
      setClientsLoading(true);

      try {
         const result = await adminClientsService.getClients({
            page: 1,
            limit: 100,
            status: "active",
         });

         setClients(result.clients ?? []);
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Clients load nahi ho paaye."
         );
      } finally {
         setClientsLoading(false);
      }
   }, []);

   useEffect(() => {
      const timer = window.setTimeout(() => {
         void fetchProjects();
      }, 250);

      return () => window.clearTimeout(timer);
   }, [fetchProjects]);

   const stats = useMemo(
      () => [
         {
            title: "Total Projects",
            value: projects.length,
            icon: FolderKanban,
            color: "text-sky-400",
            bg: "bg-sky-400/10",
         },
         {
            title: "In Progress",
            value: projects.filter((p) => p.status === "in-progress").length,
            icon: Clock3,
            color: "text-amber-400",
            bg: "bg-amber-400/10",
         },
         {
            title: "Completed",
            value: projects.filter((p) => p.status === "completed").length,
            icon: CheckCircle2,
            color: "text-emerald-400",
            bg: "bg-emerald-400/10",
         },
         {
            title: "Pending",
            value: projects.filter((p) => p.status === "pending").length,
            icon: AlertCircle,
            color: "text-rose-400",
            bg: "bg-rose-400/10",
         },
      ],
      [projects]
   );

   function openAdd() {
      setEditing(null);
      setForm({
         ...emptyForm,
         clientId: clients[0]?._id ?? "",
      });
      setError("");
      setSuccess("");
      setShowForm(true);
      void fetchClients();
   }

   function openEdit(project: AdminProject) {
      setEditing(project);
      setForm(projectToForm(project));
      setError("");
      setSuccess("");
      setShowForm(true);
      void fetchClients();
   }

   function closeForm() {
      if (saving) return;
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
   }

   async function saveProject(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();

      setError("");
      setSuccess("");

      if (!form.clientId) {
         setError("Pehle ek active client select karo.");
         return;
      }

      if (!form.description.trim()) {
         setError("Project description required hai.");
         return;
      }

      const budget = Number(form.budget);

      if (!Number.isFinite(budget) || budget < 0) {
         setError("Valid project budget enter karo.");
         return;
      }

      if (form.startDate && form.deadline && form.deadline < form.startDate) {
         setError("Deadline, start date se pehle nahi ho sakti.");
         return;
      }

      const progress =
         form.status === "completed" ? 100 : Number(form.progress);

      const payload: ProjectPayload = {
         name: form.name.trim(),
         description: form.description.trim(),
         clientId: form.clientId,
         category: form.category.trim(),
         budget,
         currency: "INR",
         priority: form.priority,
         status: form.status,
         progress,
         ...(form.startDate ? { startDate: form.startDate } : {}),
         ...(form.deadline ? { deadline: form.deadline } : {}),
         technologies: form.technologies
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
         ...(form.liveUrl.trim() ? { liveUrl: form.liveUrl.trim() } : {}),
         ...(form.repositoryUrl.trim()
            ? { repositoryUrl: form.repositoryUrl.trim() }
            : {}),
      };

      setSaving(true);

      try {
         if (editing) {
            await adminProjectsService.updateProject(editing._id, {
               name: payload.name,
               description: payload.description,
               category: payload.category,
               budget: payload.budget,
               currency: payload.currency,
               priority: payload.priority,
               status: payload.status,
               progress: payload.progress,
               ...(payload.startDate ? { startDate: payload.startDate } : {}),
               ...(payload.deadline ? { deadline: payload.deadline } : {}),
               technologies: payload.technologies,
               ...(payload.liveUrl ? { liveUrl: payload.liveUrl } : {}),
               ...(payload.repositoryUrl
                  ? { repositoryUrl: payload.repositoryUrl }
                  : {}),
            });

            setSuccess("Project successfully update ho gaya.");
         } else {
            await adminProjectsService.createProject(payload);
            setSuccess("New project successfully create ho gaya.");
         }

         setShowForm(false);
         setEditing(null);
         setForm(emptyForm);

         await fetchProjects();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Project save nahi ho paaya."
         );
      } finally {
         setSaving(false);
      }
   }

   async function deleteProject(project: AdminProject) {
      const confirmed = window.confirm(
         `Kya tum "${project.name}" project delete karna chahte ho?`
      );

      if (!confirmed) return;

      setDeletingId(project._id);
      setError("");
      setSuccess("");

      try {
         await adminProjectsService.deleteProject(project._id);

         setSelected(null);
         setSuccess("Project successfully delete ho gaya.");

         await fetchProjects();
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Project delete nahi ho paaya."
         );
      } finally {
         setDeletingId(null);
      }
   }

   async function changeStatus(
      project: AdminProject,
      status: ProjectStatus
   ) {
      setError("");
      setSuccess("");

      try {
         await adminProjectsService.updateProjectStatus(project._id, status);

         if (selected?._id === project._id) {
            setSelected({
               ...selected,
               status,
               progress: status === "completed" ? 100 : selected.progress,
            });
         }

         setSuccess("Project status update ho gaya.");
         await fetchProjects();
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Status update nahi ho paaya."
         );
      }
   }

   const activeClientList = clients.filter(
      (client) => client.status === "active"
   );

   return (
      <div className="mx-auto max-w-[1600px] space-y-8">
         {/* HEADER */}
         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <p className="text-xs font-bold tracking-[0.25em] text-[#d5a36c]">
                  PROJECT MANAGEMENT
               </p>

               <h1 className="mt-2 text-3xl font-black text-[#f5ebdd] md:text-4xl">
                  All Projects
               </h1>

               <p className="mt-2 text-sm text-[#a99582]">
                  Manage projects, clients, deadlines and progress.
               </p>
            </div>

            <div className="flex gap-3">
               <button
                  onClick={() => void fetchProjects()}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-xl border border-[#75563d] px-4 py-3 text-sm font-semibold text-[#e5bd88] hover:bg-[#38251b] disabled:opacity-50"
               >
                  <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                  Refresh
               </button>

               <button
                  onClick={openAdd}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] px-5 py-3 font-bold text-[#17120f]"
               >
                  <Plus size={19} />
                  Create Project
               </button>
            </div>
         </div>

         {/* ALERTS */}
         <AnimatePresence>
            {(error || success) && (
               <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-sm ${error
                        ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                        : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                     }`}
               >
                  {error ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                  <p className="flex-1">{error || success}</p>
                  <button
                     onClick={() => {
                        setError("");
                        setSuccess("");
                     }}
                     aria-label="Dismiss alert"
                  >
                     <X size={17} />
                  </button>
               </motion.div>
            )}
         </AnimatePresence>

         {/* STATS */}
         <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item, index) => {
               const Icon = item.icon;

               return (
                  <motion.div
                     key={item.title}
                     initial={{ opacity: 0, y: 15 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: index * 0.08 }}
                     className="rounded-2xl border border-[#493528] bg-[#211914] p-5"
                  >
                     <div className="flex items-center justify-between">
                        <span
                           className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.bg} ${item.color}`}
                        >
                           <Icon size={24} />
                        </span>

                        <span className="text-3xl font-black text-[#f5ebdd]">
                           {item.value}
                        </span>
                     </div>

                     <p className="mt-5 text-sm text-[#a99582]">{item.title}</p>
                  </motion.div>
               );
            })}
         </div>

         {/* PROJECT DIRECTORY */}
         <div className="overflow-hidden rounded-2xl border border-[#493528] bg-[#211914]">
            <div className="flex flex-col justify-between gap-4 border-b border-[#493528] p-5 lg:flex-row lg:items-center">
               <div>
                  <h2 className="text-lg font-bold text-[#f5ebdd]">
                     Project Directory
                  </h2>
                  <p className="mt-1 text-xs text-[#a99582]">
                     {projects.length} projects loaded
                  </p>
               </div>

               <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex items-center gap-3 rounded-xl border border-[#493528] bg-[#17120f] px-4">
                     <Search size={18} className="text-[#a99582]" />
                     <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search projects..."
                        className="w-full bg-transparent py-3 text-sm text-[#f5ebdd] outline-none sm:w-52"
                     />
                  </div>

                  <select
                     value={filter}
                     onChange={(event) => setFilter(event.target.value)}
                     className="rounded-xl border border-[#493528] bg-[#17120f] px-4 py-3 text-sm text-[#f5ebdd] outline-none"
                  >
                     <option value="All">All Status</option>
                     {statusOptions.map((item) => (
                        <option key={item.value} value={item.value}>
                           {item.label}
                        </option>
                     ))}
                  </select>
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-[#302219] text-xs text-[#a99582]">
                     <tr>
                        <th className="px-6 py-4">PROJECT</th>
                        <th className="px-6 py-4">CLIENT</th>
                        <th className="px-6 py-4">DEADLINE</th>
                        <th className="px-6 py-4">PROGRESS</th>
                        <th className="px-6 py-4">STATUS</th>
                        <th className="px-6 py-4">ACTIONS</th>
                     </tr>
                  </thead>

                  <tbody>
                     {loading ? (
                        <tr>
                           <td colSpan={6} className="p-12 text-center text-[#d5a36c]">
                              <span className="inline-flex items-center gap-3">
                                 <Loader2 size={20} className="animate-spin" />
                                 Loading projects...
                              </span>
                           </td>
                        </tr>
                     ) : projects.length === 0 ? (
                        <tr>
                           <td
                              colSpan={6}
                              className="p-12 text-center text-[#a99582]"
                           >
                              <FolderKanban size={36} className="mx-auto mb-3 opacity-50" />
                              No projects found. Create your first project.
                           </td>
                        </tr>
                     ) : (
                        projects.map((project) => (
                           <tr
                              key={project._id}
                              className="border-t border-[#493528] hover:bg-[#302219]/40"
                           >
                              <td className="px-6 py-5">
                                 <p className="font-semibold text-[#f5ebdd]">
                                    {project.name}
                                 </p>
                                 <p className="mt-1 text-xs text-[#a99582]">
                                    {project.category || "General"}
                                 </p>
                              </td>

                              <td className="px-6 py-5 text-sm text-[#d9cabb]">
                                 {getClientName(project.client)}
                              </td>

                              <td className="px-6 py-5 text-sm text-[#a99582]">
                                 {formatDate(project.deadline)}
                              </td>

                              <td className="px-6 py-5">
                                 <div className="flex items-center gap-3">
                                    <div className="h-2 w-24 overflow-hidden rounded-full bg-[#493528]">
                                       <div
                                          className="h-full rounded-full bg-gradient-to-r from-[#a96d3e] to-[#e5bd88]"
                                          style={{
                                             width: `${project.progress}%`,
                                          }}
                                       />
                                    </div>
                                    <span className="text-xs text-[#d9cabb]">
                                       {project.progress}%
                                    </span>
                                 </div>
                              </td>

                              <td className="px-6 py-5">
                                 <span
                                    className={`rounded-full border px-3 py-1.5 text-xs ${getStatusClass(
                                       project.status
                                    )}`}
                                 >
                                    {getStatusLabel(project.status)}
                                 </span>
                              </td>

                              <td className="px-6 py-5">
                                 <div className="flex gap-2">
                                    <button
                                       onClick={() => setSelected(project)}
                                       title="View"
                                       className="rounded-lg bg-sky-400/10 p-2 text-sky-400"
                                    >
                                       <Eye size={17} />
                                    </button>

                                    <button
                                       onClick={() => openEdit(project)}
                                       title="Edit"
                                       className="rounded-lg bg-amber-400/10 p-2 text-amber-400"
                                    >
                                       <Pencil size={17} />
                                    </button>

                                    <button
                                       onClick={() => void deleteProject(project)}
                                       disabled={deletingId === project._id}
                                       title="Delete"
                                       className="rounded-lg bg-rose-400/10 p-2 text-rose-400 disabled:opacity-50"
                                    >
                                       {deletingId === project._id ? (
                                          <Loader2 size={17} className="animate-spin" />
                                       ) : (
                                          <Trash2 size={17} />
                                       )}
                                    </button>
                                 </div>
                              </td>
                           </tr>
                        ))
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         {/* CREATE / EDIT MODAL */}
         <AnimatePresence>
            {showForm && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
                  <motion.form
                     initial={{ opacity: 0, scale: 0.95, y: 20 }}
                     animate={{ opacity: 1, scale: 1, y: 0 }}
                     exit={{ opacity: 0, scale: 0.95 }}
                     onSubmit={saveProject}
                     className="my-auto w-full max-w-2xl space-y-5 rounded-3xl border border-[#75563d] bg-[#211914] p-7"
                  >
                     <div className="flex items-center justify-between">
                        <div>
                           <h2 className="text-2xl font-bold text-[#f5ebdd]">
                              {editing ? "Edit Project" : "Create Project"}
                           </h2>
                           <p className="mt-1 text-sm text-[#a99582]">
                              Project details aur client assignment.
                           </p>
                        </div>

                        <button
                           type="button"
                           onClick={closeForm}
                           className="rounded-lg bg-rose-400/10 p-2 text-rose-400"
                        >
                           <X size={20} />
                        </button>
                     </div>

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Project Name *
                        </label>
                        <input
                           required
                           minLength={2}
                           maxLength={150}
                           value={form.name}
                           onChange={(event) =>
                              setForm({ ...form, name: event.target.value })
                           }
                           placeholder="Enter project name"
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none focus:border-[#d5a36c]"
                        />
                     </div>

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Project Description *
                        </label>
                        <textarea
                           required
                           minLength={1}
                           maxLength={5000}
                           rows={3}
                           value={form.description}
                           onChange={(event) =>
                              setForm({ ...form, description: event.target.value })
                           }
                           placeholder="Describe the project..."
                           className="w-full resize-y rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none focus:border-[#d5a36c]"
                        />
                     </div>

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Assign Client *
                        </label>

                        <select
                           required
                           value={form.clientId}
                           onChange={(event) =>
                              setForm({ ...form, clientId: event.target.value })
                           }
                           disabled={clientsLoading}
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                        >
                           <option value="">
                              {clientsLoading ? "Loading clients..." : "Select active client"}
                           </option>

                           {activeClientList.map((client) => (
                              <option key={client._id} value={client._id}>
                                 {client.firstName} {client.lastName} - {client.email}
                              </option>
                           ))}
                        </select>

                        {!clientsLoading && activeClientList.length === 0 && (
                           <p className="mt-2 text-xs text-amber-400">
                              Koi active client nahi mila. Pehle Client Management mein
                              client create/activate karo.
                           </p>
                        )}
                     </div>

                     <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Category
                           </label>
                           <select
                              value={form.category}
                              onChange={(event) =>
                                 setForm({ ...form, category: event.target.value })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           >
                              <option>Website</option>
                              <option>Web Application</option>
                              <option>E-commerce</option>
                              <option>School Management</option>
                              <option>Hospital Management</option>
                              <option>Restaurant Management</option>
                              <option>Hotel Management</option>
                              <option>SEO</option>
                              <option>Other</option>
                           </select>
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Project Budget (₹) *
                           </label>
                           <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              value={form.budget}
                              onChange={(event) =>
                                 setForm({ ...form, budget: event.target.value })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>
                     </div>

                     <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Start Date
                           </label>
                           <input
                              type="date"
                              value={form.startDate}
                              onChange={(event) =>
                                 setForm({ ...form, startDate: event.target.value })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Deadline
                           </label>
                           <input
                              type="date"
                              value={form.deadline}
                              onChange={(event) =>
                                 setForm({ ...form, deadline: event.target.value })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>
                     </div>

                     <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Priority
                           </label>
                           <select
                              value={form.priority}
                              onChange={(event) =>
                                 setForm({
                                    ...form,
                                    priority: event.target.value as ProjectPriority,
                                 })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           >
                              {priorityOptions.map((priority) => (
                                 <option key={priority} value={priority}>
                                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                                 </option>
                              ))}
                           </select>
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Project Status
                           </label>
                           <select
                              value={form.status}
                              onChange={(event) =>
                                 setForm({
                                    ...form,
                                    status: event.target.value as ProjectStatus,
                                    progress:
                                       event.target.value === "completed"
                                          ? 100
                                          : form.progress,
                                 })
                              }
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           >
                              {statusOptions.map((item) => (
                                 <option key={item.value} value={item.value}>
                                    {item.label}
                                 </option>
                              ))}
                           </select>
                        </div>
                     </div>

                     <div>
                        <div className="mb-2 flex justify-between text-sm text-[#d9cabb]">
                           <label>Project Progress</label>
                           <span>
                              {form.status === "completed" ? 100 : form.progress}%
                           </span>
                        </div>
                        <input
                           type="range"
                           min="0"
                           max="100"
                           disabled={form.status === "completed"}
                           value={form.status === "completed" ? 100 : form.progress}
                           onChange={(event) =>
                              setForm({
                                 ...form,
                                 progress: Number(event.target.value),
                              })
                           }
                           className="w-full accent-[#d5a36c]"
                        />
                     </div>

                     <div>
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Technologies
                        </label>
                        <input
                           value={form.technologies}
                           onChange={(event) =>
                              setForm({ ...form, technologies: event.target.value })
                           }
                           placeholder="Next.js, React, Node.js, MongoDB"
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                        />
                        <p className="mt-1 text-xs text-[#a99582]">
                           Technologies ko comma se separate karo.
                        </p>
                     </div>

                     <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Live Website URL
                           </label>
                           <input
                              type="url"
                              value={form.liveUrl}
                              onChange={(event) =>
                                 setForm({ ...form, liveUrl: event.target.value })
                              }
                              placeholder="https://example.com"
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>

                        <div>
                           <label className="mb-2 block text-sm text-[#d9cabb]">
                              Repository URL
                           </label>
                           <input
                              type="url"
                              value={form.repositoryUrl}
                              onChange={(event) =>
                                 setForm({ ...form, repositoryUrl: event.target.value })
                              }
                              placeholder="https://github.com/..."
                              className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-4 text-sm text-[#f5ebdd] outline-none"
                           />
                        </div>
                     </div>

                     {error && (
                        <p className="text-sm text-rose-400">{error}</p>
                     )}

                     <div className="flex gap-3 pt-2">
                        <button
                           type="button"
                           onClick={closeForm}
                           disabled={saving}
                           className="flex-1 rounded-xl border border-[#75563d] py-4 text-[#d9cabb] disabled:opacity-50"
                        >
                           Cancel
                        </button>

                        <button
                           type="submit"
                           disabled={saving || clientsLoading || activeClientList.length === 0}
                           className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d5a36c] to-[#a96d3e] py-4 font-bold text-[#17120f] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                           {saving ? (
                              <>
                                 <Loader2 size={18} className="animate-spin" />
                                 Saving...
                              </>
                           ) : editing ? (
                              "Save Changes"
                           ) : (
                              "Create Project"
                           )}
                        </button>
                     </div>
                  </motion.form>
               </div>
            )}
         </AnimatePresence>

         {/* PROJECT DETAILS */}
         <AnimatePresence>
            {selected && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                  <motion.div
                     initial={{ opacity: 0, scale: 0.95 }}
                     animate={{ opacity: 1, scale: 1 }}
                     exit={{ opacity: 0 }}
                     className="w-full max-w-lg rounded-3xl border border-[#75563d] bg-[#211914] p-7"
                  >
                     <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-[#f5ebdd]">
                           Project Details
                        </h2>
                        <button
                           onClick={() => setSelected(null)}
                           className="text-rose-400"
                        >
                           <X />
                        </button>
                     </div>

                     <h3 className="mt-7 text-2xl font-bold text-[#e5bd88]">
                        {selected.name}
                     </h3>

                     <p className="mt-3 flex items-center gap-2 text-sm text-[#c7b8a6]">
                        <UserRound size={17} className="text-sky-400" />
                        {getClientName(selected.client)}
                     </p>

                     <p className="mt-3 flex items-center gap-2 text-sm text-[#c7b8a6]">
                        <CalendarDays size={17} className="text-amber-400" />
                        Deadline: {formatDate(selected.deadline)}
                     </p>

                     <p className="mt-3 text-sm text-[#c7b8a6]">
                        Category: {selected.category || "General"}
                     </p>

                     <p className="mt-3 text-sm text-[#c7b8a6]">
                        Budget: ₹{Number(selected.budget || 0).toLocaleString("en-IN")}
                     </p>

                     <p className="mt-3 text-sm text-[#c7b8a6]">
                        Priority:{" "}
                        <span
                           className={`rounded-md px-2 py-1 ${getPriorityClass(
                              selected.priority
                           )}`}
                        >
                           {selected.priority}
                        </span>
                     </p>

                     <p className="mt-5 text-sm text-[#a99582]">
                        Progress: {selected.progress}%
                     </p>

                     <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#493528]">
                        <div
                           className="h-full bg-gradient-to-r from-[#a96d3e] to-[#e5bd88]"
                           style={{ width: `${selected.progress}%` }}
                        />
                     </div>

                     <p className="mt-5 text-sm text-[#c7b8a6]">
                        Status: {getStatusLabel(selected.status)}
                     </p>

                     {selected.description && (
                        <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-[#a99582]">
                           {selected.description}
                        </p>
                     )}

                     {selected.technologies?.length ? (
                        <p className="mt-4 text-sm text-[#c7b8a6]">
                           Technologies: {selected.technologies.join(", ")}
                        </p>
                     ) : null}

                     {selected.liveUrl && (
                        <a
                           href={selected.liveUrl}
                           target="_blank"
                           rel="noreferrer"
                           className="mt-4 inline-flex items-center gap-2 text-sm text-sky-400"
                        >
                           Open Live Website <ExternalLink size={15} />
                        </a>
                     )}

                     <div className="mt-6">
                        <label className="mb-2 block text-sm text-[#d9cabb]">
                           Update Project Status
                        </label>

                        <select
                           value={selected.status}
                           onChange={(event) =>
                              void changeStatus(
                                 selected,
                                 event.target.value as ProjectStatus
                              )
                           }
                           className="w-full rounded-xl border border-[#75563d]/60 bg-[#17120f] p-3 text-sm text-[#f5ebdd] outline-none"
                        >
                           {statusOptions.map((item) => (
                              <option key={item.value} value={item.value}>
                                 {item.label}
                              </option>
                           ))}
                        </select>
                     </div>

                     <button
                        onClick={() => setSelected(null)}
                        className="mt-7 w-full rounded-xl border border-[#75563d] py-3 text-[#e5bd88]"
                     >
                        Close
                     </button>
                  </motion.div>
               </div>
            )}
         </AnimatePresence>
      </div>
   );
}



