
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
   Plus,
   Search,
   FolderKanban,
   ExternalLink,
   Pencil,
   Trash2,
   Star,
   CheckCircle2,
   Clock3,
   RefreshCw,
   Image as ImageIcon,
   Upload,
   Loader2,
   AlertCircle,
   X,
} from "lucide-react";

import {
   adminPortfolioService,
   type PortfolioProject,
   type PortfolioPayload,
   type PortfolioStatus,
} from "../../services/adminPortfolioService";

const emptyForm: PortfolioPayload = {
   title: "",
   shortDescription: "",
   description: "",
   category: "Web Development",
   clientName: "",
   thumbnail: "",
   images: [],
   technologies: [],
   liveUrl: "",
   repositoryUrl: "",
   status: "draft",
   isFeatured: false,
   displayOrder: 0,
   seoTitle: "",
   seoDescription: "",
};

const inputClass =
   "w-full rounded-xl border border-[#59402e] bg-[#17110d] px-4 py-3 text-sm text-[#f7eadb] outline-none placeholder:text-[#806b58] focus:border-[#d99550]";

const labelClass = "mb-2 block text-sm font-medium text-[#d8bda3]";

// Compress a selected image in the browser and return a small base64 data URL.
// This keeps uploads simple: no separate upload endpoint or cloud account is needed.
async function imageFileToDataUrl(file: File): Promise<string> {
   if (!file.type.startsWith("image/")) {
      throw new Error("Please select an image file.");
   }

   const image = new Image();
   const objectUrl = URL.createObjectURL(file);

   try {
      await new Promise<void>((resolve, reject) => {
         image.onload = () => resolve();
         image.onerror = () => reject(new Error("Image file read nahi ho payi."));
         image.src = objectUrl;
      });

      const maxDimension = 1400;
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image compression supported nahi hai.");

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      let quality = 0.78;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);

      while (dataUrl.length > 450_000 && quality > 0.4) {
         quality -= 0.08;
         dataUrl = canvas.toDataURL("image/jpeg", quality);
      }

      if (dataUrl.length > 500_000) {
         throw new Error("Image bahut badi hai. Chhoti image select karein.");
      }

      return dataUrl;
   } finally {
      URL.revokeObjectURL(objectUrl);
   }
}

export default function Portfolio() {
   const [projects, setProjects] = useState<PortfolioProject[]>([]);
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [editingLoadingId, setEditingLoadingId] = useState<string | null>(null);
   const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
   const [error, setError] = useState("");
   const [notice, setNotice] = useState("");

   const [search, setSearch] = useState("");
   const [filter, setFilter] = useState<
      "all" | PortfolioStatus | "featured"
   >("all");

   const [modalOpen, setModalOpen] = useState(false);
   const [editingId, setEditingId] = useState<string | null>(null);

   const [form, setForm] = useState<PortfolioPayload>(emptyForm);
   const [imageText, setImageText] = useState("");
   const [technologyText, setTechnologyText] = useState("");

   // ==========================================
   // LOAD PROJECTS
   // ==========================================

   const loadProjects = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const result = await adminPortfolioService.getAll({
            limit: 100,
         });

         setProjects(result.projects || []);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Portfolio load nahi ho paya."
         );
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      void loadProjects();
   }, [loadProjects]);

   // ==========================================
   // STATISTICS
   // ==========================================

   const stats = useMemo(() => ({
      total: projects.length,
      published: projects.filter(
         (p) => p.status === "published"
      ).length,
      draft: projects.filter(
         (p) => p.status === "draft"
      ).length,
      featured: projects.filter(
         (p) => p.isFeatured
      ).length,
   }), [projects]);

   // ==========================================
   // SEARCH AND FILTER
   // ==========================================

   const filteredProjects = useMemo(() => {
      const term = search.trim().toLowerCase();

      return projects.filter((project) => {
         const matchesSearch =
            !term ||
            project.title.toLowerCase().includes(term) ||
            project.category.toLowerCase().includes(term) ||
            project.shortDescription.toLowerCase().includes(term) ||
            (project.clientName || "").toLowerCase().includes(term);

         const matchesFilter =
            filter === "all" ||
            (filter === "featured"
               ? project.isFeatured
               : project.status === filter);

         return matchesSearch && matchesFilter;
      });
   }, [projects, search, filter]);

   // ==========================================
   // FORM HELPERS
   // ==========================================

   const updateField = <K extends keyof PortfolioPayload>(
      key: K,
      value: PortfolioPayload[K]
   ) => {
      setForm((current) => ({
         ...current,
         [key]: value,
      }));
   };

   const handleThumbnailFile = async (file?: File) => {
      if (!file) return;
      setError("");
      try {
         const dataUrl = await imageFileToDataUrl(file);
         updateField("thumbnail", dataUrl);
      } catch (err) {
         setError(err instanceof Error ? err.message : "Thumbnail upload nahi hua.");
      }
   };

   const handleAdditionalImageFiles = async (files: FileList | null) => {
      if (!files?.length) return;
      setError("");
      try {
         const current = imageText.split("\n").map((item) => item.trim()).filter(Boolean);
         const selected = Array.from(files);
         if (current.length + selected.length > 6) {
            throw new Error("Maximum 6 additional images upload kar sakte hain.");
         }
         const uploaded = await Promise.all(selected.map(imageFileToDataUrl));
         setImageText([...current, ...uploaded].join("\n"));
      } catch (err) {
         setError(err instanceof Error ? err.message : "Additional images upload nahi hui.");
      }
   };

   const removeAdditionalImage = (index: number) => {
      const current = imageText.split("\n").map((item) => item.trim()).filter(Boolean);
      setImageText(current.filter((_, itemIndex) => itemIndex !== index).join("\n"));
   };

   const openCreate = () => {
      setEditingId(null);
      setForm({ ...emptyForm });
      setImageText("");
      setTechnologyText("");
      setError("");
      setNotice("");
      setModalOpen(true);
   };

   const openEdit = async (project: PortfolioProject) => {
      setEditingLoadingId(project._id);
      setError("");
      setNotice("");

      try {
         // Fetch the latest record before opening the edit form.
         const latest = await adminPortfolioService.getById(project._id);

         setEditingId(latest._id);
         setForm({
            title: latest.title,
            slug: latest.slug,
            shortDescription: latest.shortDescription,
            description: latest.description,
            category: latest.category,
            clientName: latest.clientName || "",
            thumbnail: latest.thumbnail,
            images: latest.images || [],
            technologies: latest.technologies || [],
            liveUrl: latest.liveUrl || "",
            repositoryUrl: latest.repositoryUrl || "",
            projectDate: latest.projectDate?.slice(0, 10) || "",
            completionDate: latest.completionDate?.slice(0, 10) || "",
            status: latest.status,
            isFeatured: latest.isFeatured,
            displayOrder: latest.displayOrder || 0,
            seoTitle: latest.seoTitle || "",
            seoDescription: latest.seoDescription || "",
         });

         setImageText((latest.images || []).join("\n"));
         setTechnologyText((latest.technologies || []).join(", "));
         setModalOpen(true);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Project details load nahi ho paye."
         );
      } finally {
         setEditingLoadingId(null);
      }
   };

   // ==========================================
   // CREATE / UPDATE PROJECT
   // ==========================================

   const handleSave = async (
      event: FormEvent<HTMLFormElement>
   ) => {
      event.preventDefault();

      setError("");
      setNotice("");

      if (
         !form.title.trim() ||
         !form.category.trim() ||
         !form.shortDescription.trim() ||
         !form.description.trim() ||
         !form.thumbnail.trim()
      ) {
         setError(
            "Title, category, description aur thumbnail image required hain."
         );
         return;
      }

      const selectedImages = imageText
         .split("\n")
         .map((value) => value.trim())
         .filter(Boolean);

      if (selectedImages.length > 6) {
         setError("Maximum 6 additional images upload kar sakte hain.");
         return;
      }

      const payload: PortfolioPayload = {
         ...form,
         slug:
            form.slug?.trim() ||
            form.title
               .toLowerCase()
               .trim()
               .replace(/[^a-z0-9]+/g, "-")
               .replace(/^-|-$/g, ""),
         images: imageText
            .split("\n")
            .map((value) => value.trim())
            .filter(Boolean),
         technologies: technologyText
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
         displayOrder: Number(form.displayOrder) || 0,
      };

      setSaving(true);

      try {
         if (editingId) {
            await adminPortfolioService.update(editingId, payload);
            setNotice("Project successfully update ho gaya.");
         } else {
            await adminPortfolioService.create(payload);
            setNotice("New project successfully add ho gaya.");
         }

         setModalOpen(false);
         await loadProjects();
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Project save nahi ho paya."
         );
      } finally {
         setSaving(false);
      }
   };

   // ==========================================
   // DELETE PROJECT
   // ==========================================

   const handleDelete = async (project: PortfolioProject) => {
      const confirmed = window.confirm(
         `"${project.title}" ko permanently delete karna hai?`
      );

      if (!confirmed) return;

      setError("");
      setNotice("");

      try {
         await adminPortfolioService.delete(project._id);

         setProjects((current) =>
            current.filter((p) => p._id !== project._id)
         );

         setNotice("Project delete ho gaya.");
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Delete nahi ho paya."
         );
      }
   };

   // ==========================================
   // UPDATE STATUS
   // ==========================================

   const handleStatus = async (
      project: PortfolioProject,
      status: PortfolioStatus
   ) => {
      if (statusUpdatingId) return;

      setError("");
      setNotice("");
      setStatusUpdatingId(project._id);

      try {
         const updated = await adminPortfolioService.updateStatus(
            project._id,
            status
         );

         setProjects((current) =>
            current.map((item) =>
               item._id === project._id
                  ? { ...item, ...updated, status }
                  : item
            )
         );

         setNotice(`"${project.title}" ka status ${status} ho gaya.`);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Status update nahi hua."
         );
      } finally {
         setStatusUpdatingId(null);
      }
   };

   const statusStyle = (status: PortfolioStatus) => {
      if (status === "published") {
         return "bg-emerald-500/15 text-emerald-400";
      }

      if (status === "archived") {
         return "bg-red-500/15 text-red-400";
      }

      return "bg-amber-500/15 text-amber-400";
   };

   // ==========================================
   // UI
   // ==========================================

   return (
      <div className="min-h-screen bg-[#120d09] px-4 py-7 text-[#f7eadb] md:px-8">
         <div className="mx-auto max-w-[1500px]">

            <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
               <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-[#d99550]">
                     Showcase your work
                  </p>

                  <h1 className="text-3xl font-bold md:text-4xl">
                     Portfolio Management
                  </h1>

                  <p className="mt-2 text-sm text-[#aa9078]">
                     Manage and showcase your best projects.
                  </p>
               </div>

               <div className="flex gap-3">
                  <button
                     onClick={() => void loadProjects()}
                     disabled={loading}
                     className="rounded-xl border border-[#59402e] p-3 text-[#d99550] hover:bg-[#2b1d13]"
                     title="Refresh"
                  >
                     <RefreshCw
                        size={19}
                        className={loading ? "animate-spin" : ""}
                     />
                  </button>

                  <button
                     onClick={openCreate}
                     className="flex items-center gap-2 rounded-xl bg-[#d99550] px-5 py-3 font-semibold text-[#21150c] hover:bg-[#e9a965]"
                  >
                     <Plus size={19} />
                     Add Project
                  </button>
               </div>
            </div>

            {error && (
               <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-700 bg-red-950/60 p-4 text-sm text-red-300">
                  <AlertCircle size={19} />
                  {error}
               </div>
            )}

            {notice && (
               <div className="mb-5 rounded-xl border border-emerald-800 bg-emerald-950/50 p-4 text-sm text-emerald-300">
                  {notice}
               </div>
            )}

            {/* STATS */}

            <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
               {[
                  {
                     label: "Total Projects",
                     value: stats.total,
                     icon: FolderKanban,
                     color: "text-sky-400",
                  },
                  {
                     label: "Published",
                     value: stats.published,
                     icon: CheckCircle2,
                     color: "text-emerald-400",
                  },
                  {
                     label: "Draft Projects",
                     value: stats.draft,
                     icon: Clock3,
                     color: "text-amber-400",
                  },
                  {
                     label: "Featured",
                     value: stats.featured,
                     icon: Star,
                     color: "text-fuchsia-400",
                  },
               ].map((item) => (
                  <motion.div
                     key={item.label}
                     initial={{ opacity: 0, y: 12 }}
                     animate={{ opacity: 1, y: 0 }}
                     className="rounded-2xl border border-[#493323] bg-[#241910] p-6"
                  >
                     <div className="mb-5 flex items-center justify-between">
                        <span className="text-sm text-[#b99c80]">
                           {item.label}
                        </span>

                        <item.icon
                           className={item.color}
                           size={23}
                        />
                     </div>

                     <p className="text-3xl font-bold">
                        {item.value}
                     </p>
                  </motion.div>
               ))}
            </div>

            {/* SEARCH AND FILTER */}

            <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#493323] bg-[#241910] p-4 lg:flex-row lg:items-center lg:justify-between">
               <div className="relative w-full lg:max-w-md">
                  <Search
                     className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9a8068]"
                     size={18}
                  />

                  <input
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     placeholder="Search projects..."
                     className={`${inputClass} pl-11`}
                  />
               </div>

               <div className="flex flex-wrap gap-2">
                  {(
                     ["all", "published", "draft", "archived", "featured"] as const
                  ).map((value) => (
                     <button
                        key={value}
                        onClick={() => setFilter(value)}
                        className={`rounded-xl px-4 py-2.5 text-sm capitalize transition ${filter === value
                           ? "bg-[#d99550] font-semibold text-[#21150c]"
                           : "border border-[#59402e] text-[#c9ad91] hover:bg-[#342316]"
                           }`}
                     >
                        {value}
                     </button>
                  ))}
               </div>
            </div>

            <div className="mb-3 flex items-center justify-between">
               <h2 className="text-xl font-bold">All Projects</h2>

               <span className="text-sm text-[#a88d73]">
                  {filteredProjects.length} projects found
               </span>
            </div>

            {/* PROJECT LIST */}

            {loading ? (
               <div className="flex min-h-64 items-center justify-center gap-3 text-[#d99550]">
                  <Loader2 className="animate-spin" />
                  Loading portfolio...
               </div>
            ) : filteredProjects.length === 0 ? (
               <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[#59402e] bg-[#21170f] text-center">
                  <FolderKanban
                     size={42}
                     className="mb-4 text-[#d99550]"
                  />

                  <h3 className="text-lg font-semibold">
                     No projects found
                  </h3>

                  <p className="mt-2 text-sm text-[#a88d73]">
                     {search || filter !== "all"
                        ? "Search ya filter change karke dekhein."
                        : "Apna first portfolio project add karein."}
                  </p>

                  {!search && filter === "all" && (
                     <button
                        onClick={openCreate}
                        className="mt-5 rounded-lg bg-[#d99550] px-4 py-2 font-semibold text-[#21150c]"
                     >
                        Add First Project
                     </button>
                  )}
               </div>
            ) : (
               <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredProjects.map((project) => (
                     <motion.article
                        key={project._id}
                        layout
                        className="overflow-hidden rounded-2xl border border-[#493323] bg-[#241910]"
                     >
                        <div className="relative h-48 bg-[#17110d]">
                           {project.thumbnail ? (
                              <img
                                 src={project.thumbnail}
                                 alt={project.title}
                                 className="h-full w-full object-cover"
                                 onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                 }}
                              />
                           ) : (
                              <div className="flex h-full items-center justify-center text-[#a17b55]">
                                 <ImageIcon size={40} />
                              </div>
                           )}

                           <div className="absolute left-3 top-3 flex gap-2">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(project.status)}`}>
                                 {project.status}
                              </span>

                              {project.isFeatured && (
                                 <span className="flex items-center gap-1 rounded-full bg-[#d99550] px-3 py-1 text-xs font-bold text-[#21150c]">
                                    <Star size={12} />
                                    Featured
                                 </span>
                              )}
                           </div>
                        </div>

                        <div className="p-5">
                           <div className="mb-2 flex items-center justify-between gap-3">
                              <span className="text-xs font-semibold uppercase tracking-wider text-[#d99550]">
                                 {project.category}
                              </span>

                              <span className="text-xs text-[#8f775f]">
                                 {project.clientName || "No client"}
                              </span>
                           </div>

                           <h3 className="truncate text-xl font-bold">
                              {project.title}
                           </h3>

                           <p className="mt-2 min-h-10 text-sm leading-5 text-[#b49a80]">
                              {project.shortDescription}
                           </p>

                           <div className="mt-4 flex flex-wrap gap-2">
                              {(project.technologies || [])
                                 .slice(0, 4)
                                 .map((technology) => (
                                    <span
                                       key={technology}
                                       className="rounded-md bg-[#382719] px-2 py-1 text-xs text-[#d7b999]"
                                    >
                                       {technology}
                                    </span>
                                 ))}
                           </div>

                           <div className="mt-5 flex items-center justify-between border-t border-[#493323] pt-4">
                              <div className="flex gap-3">
                                 {project.liveUrl && (
                                    <a
                                       href={project.liveUrl}
                                       target="_blank"
                                       rel="noreferrer"
                                       className="text-[#d99550] hover:text-white"
                                       title="Live website"
                                    >
                                       <ExternalLink size={18} />
                                    </a>
                                 )}

                                 {project.repositoryUrl && (
                                    <a
                                       href={project.repositoryUrl}
                                       target="_blank"
                                       rel="noreferrer"
                                       className="text-[#d99550] hover:text-white"
                                       title="Repository"
                                    >
                                       <FolderKanban size={18} />
                                    </a>
                                 )}
                              </div>

                              <div className="flex items-center gap-2">
                                 <select
                                    value={project.status}
                                    disabled={statusUpdatingId === project._id || statusUpdatingId !== null}
                                    onChange={(e) =>
                                       void handleStatus(
                                          project,
                                          e.target.value as PortfolioStatus
                                       )
                                    }
                                    className="max-w-28 rounded-lg border border-[#59402e] bg-[#17110d] px-2 py-2 text-xs text-[#e8d4bf]"
                                    title="Change status"
                                 >
                                    <option value="draft">Draft</option>
                                    <option value="published">Published</option>
                                    <option value="archived">Archived</option>
                                 </select>

                                 <button
                                    onClick={() => void openEdit(project)}
                                    disabled={editingLoadingId === project._id}
                                    className="rounded-lg border border-[#59402e] p-2 text-[#d99550] hover:bg-[#382719] disabled:cursor-not-allowed disabled:opacity-50"
                                    title="Edit"
                                 >
                                    {editingLoadingId === project._id ? (
                                       <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                       <Pencil size={16} />
                                    )}
                                 </button>

                                 <button
                                    onClick={() => void handleDelete(project)}
                                    className="rounded-lg border border-red-900 p-2 text-red-400 hover:bg-red-950"
                                    title="Delete"
                                 >
                                    <Trash2 size={16} />
                                 </button>
                              </div>
                           </div>
                        </div>
                     </motion.article>
                  ))}
               </div>
            )}
         </div>

         {/* CREATE / EDIT MODAL */}

         {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
               <div className="my-6 w-full max-w-3xl rounded-2xl border border-[#59402e] bg-[#21170f] shadow-2xl">

                  <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-[#493323] bg-[#21170f] p-5">
                     <div>
                        <h2 className="text-xl font-bold">
                           {editingId ? "Edit Project" : "Add New Project"}
                        </h2>

                        <p className="mt-1 text-xs text-[#a88d73]">
                           Project details fill karein.
                        </p>
                     </div>

                     <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="rounded-lg p-2 text-[#d99550] hover:bg-[#382719]"
                     >
                        <X size={21} />
                     </button>
                  </div>

                  <form onSubmit={handleSave} className="space-y-5 p-5">

                     <div>
                        <label className={labelClass}>Project Title *</label>
                        <input
                           className={inputClass}
                           value={form.title}
                           onChange={(e) => updateField("title", e.target.value)}
                           placeholder="School Management System"
                           required
                        />
                     </div>

                     <div className="grid gap-4 md:grid-cols-2">
                        <div>
                           <label className={labelClass}>Category *</label>
                           <input
                              className={inputClass}
                              value={form.category}
                              onChange={(e) => updateField("category", e.target.value)}
                              placeholder="Web Development"
                              required
                           />
                        </div>

                        <div>
                           <label className={labelClass}>Client Name</label>
                           <input
                              className={inputClass}
                              value={form.clientName || ""}
                              onChange={(e) => updateField("clientName", e.target.value)}
                              placeholder="Client name"
                           />
                        </div>
                     </div>

                     <div>
                        <label className={labelClass}>Short Description *</label>
                        <textarea
                           className={inputClass}
                           rows={2}
                           maxLength={300}
                           value={form.shortDescription}
                           onChange={(e) => updateField("shortDescription", e.target.value)}
                           placeholder="Short project summary..."
                           required
                        />
                     </div>

                     <div>
                        <label className={labelClass}>Full Description *</label>
                        <textarea
                           className={inputClass}
                           rows={5}
                           value={form.description}
                           onChange={(e) => updateField("description", e.target.value)}
                           placeholder="Describe the project..."
                           required
                        />
                     </div>

                     <div>
                        <label className={labelClass}>Thumbnail Image *</label>
                        <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-[#8b623e] bg-[#17110d] px-4 py-5 text-sm text-[#e8c7a5] transition hover:border-[#d99550] hover:bg-[#241910]">
                           <Upload size={19} className="text-[#d99550]" />
                           <span>{form.thumbnail ? "Change thumbnail image" : "Choose image from computer"}</span>
                           <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                 void handleThumbnailFile(e.target.files?.[0]);
                                 e.currentTarget.value = "";
                              }}
                           />
                        </label>
                        <p className="mt-2 text-xs text-[#9d8268]">
                           JPG, PNG or WebP. Image automatically compress hogi.
                        </p>
                        {form.thumbnail && (
                           <div className="relative mt-3">
                              <img
                                 src={form.thumbnail}
                                 alt="Thumbnail preview"
                                 className="h-44 w-full rounded-xl border border-[#59402e] object-cover"
                              />
                              <button
                                 type="button"
                                 onClick={() => updateField("thumbnail", "")}
                                 className="absolute right-2 top-2 rounded-lg bg-black/75 px-3 py-1.5 text-xs text-white hover:bg-red-700"
                              >
                                 Remove
                              </button>
                           </div>
                        )}
                     </div>

                     <div>
                        <label className={labelClass}>Additional Project Images (maximum 6)</label>
                        <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-[#8b623e] bg-[#17110d] px-4 py-5 text-sm text-[#e8c7a5] transition hover:border-[#d99550] hover:bg-[#241910]">
                           <ImageIcon size={19} className="text-[#d99550]" />
                           Choose additional images
                           <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                 void handleAdditionalImageFiles(e.target.files);
                                 e.currentTarget.value = "";
                              }}
                           />
                        </label>
                        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                           {imageText.split("\n").map((src, index) => src.trim() ? (
                              <div key={`${index}-${src.slice(0, 24)}`} className="relative">
                                 <img
                                    src={src}
                                    alt={`Project image ${index + 1}`}
                                    className="h-28 w-full rounded-lg border border-[#59402e] object-cover"
                                 />
                                 <button
                                    type="button"
                                    onClick={() => removeAdditionalImage(index)}
                                    className="absolute right-1 top-1 rounded-md bg-black/75 px-2 py-1 text-xs text-white hover:bg-red-700"
                                 >
                                    Remove
                                 </button>
                              </div>
                           ) : null)}
                        </div>
                     </div>

                     <div>
                        <label className={labelClass}>
                           Technologies (comma separated)
                        </label>

                        <input
                           className={inputClass}
                           value={technologyText}
                           onChange={(e) => setTechnologyText(e.target.value)}
                           placeholder="React, Node.js, MongoDB, Tailwind CSS"
                        />
                     </div>

                     <div className="grid gap-4 md:grid-cols-2">
                        <div>
                           <label className={labelClass}>Live Website URL</label>
                           <input
                              className={inputClass}
                              value={form.liveUrl || ""}
                              onChange={(e) => updateField("liveUrl", e.target.value)}
                              placeholder="https://example.com"
                           />
                        </div>

                        <div>
                           <label className={labelClass}>Repository URL</label>
                           <input
                              className={inputClass}
                              value={form.repositoryUrl || ""}
                              onChange={(e) => updateField("repositoryUrl", e.target.value)}
                              placeholder="https://github.com/..."
                           />
                        </div>

                        <div>
                           <label className={labelClass}>Project Date</label>
                           <input
                              type="date"
                              className={inputClass}
                              value={form.projectDate || ""}
                              onChange={(e) => updateField("projectDate", e.target.value)}
                           />
                        </div>

                        <div>
                           <label className={labelClass}>Completion Date</label>
                           <input
                              type="date"
                              className={inputClass}
                              value={form.completionDate || ""}
                              onChange={(e) => updateField("completionDate", e.target.value)}
                           />
                        </div>

                        <div>
                           <label className={labelClass}>Status</label>
                           <select
                              className={inputClass}
                              value={form.status}
                              onChange={(e) =>
                                 updateField("status", e.target.value as PortfolioStatus)
                              }
                           >
                              <option value="draft">Draft</option>
                              <option value="published">Published</option>
                              <option value="archived">Archived</option>
                           </select>
                        </div>

                        <div>
                           <label className={labelClass}>Display Order</label>
                           <input
                              type="number"
                              min="0"
                              className={inputClass}
                              value={form.displayOrder}
                              onChange={(e) =>
                                 updateField("displayOrder", Number(e.target.value))
                              }
                           />
                        </div>
                     </div>

                     <div className="rounded-xl border border-[#59402e] bg-[#17110d] p-4">
                        <label className="flex cursor-pointer items-center gap-3 text-sm text-[#e8d4bf]">
                           <input
                              type="checkbox"
                              checked={form.isFeatured}
                              onChange={(e) => updateField("isFeatured", e.target.checked)}
                              className="h-4 w-4 accent-[#d99550]"
                           />
                           Mark this project as Featured
                        </label>
                     </div>

                     <div className="grid gap-4 md:grid-cols-2">
                        <div>
                           <label className={labelClass}>SEO Title</label>
                           <input
                              className={inputClass}
                              value={form.seoTitle || ""}
                              onChange={(e) => updateField("seoTitle", e.target.value)}
                              maxLength={70}
                              placeholder="SEO title"
                           />
                        </div>

                        <div>
                           <label className={labelClass}>SEO Description</label>
                           <textarea
                              className={inputClass}
                              rows={2}
                              value={form.seoDescription || ""}
                              onChange={(e) => updateField("seoDescription", e.target.value)}
                              maxLength={200}
                              placeholder="SEO description"
                           />
                        </div>
                     </div>

                     {error && (
                        <div className="rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">
                           {error}
                        </div>
                     )}

                     <div className="flex flex-wrap justify-end gap-3 border-t border-[#493323] pt-5">
                        <button
                           type="button"
                           onClick={() => setModalOpen(false)}
                           className="rounded-xl border border-[#59402e] px-5 py-3 text-sm text-[#d8bda3] hover:bg-[#382719]"
                        >
                           Cancel
                        </button>

                        <button
                           type="submit"
                           disabled={saving}
                           className="flex items-center gap-2 rounded-xl bg-[#d99550] px-6 py-3 font-semibold text-[#21150c] disabled:opacity-60"
                        >
                           {saving && (
                              <Loader2 size={17} className="animate-spin" />
                           )}

                           {saving
                              ? "Saving..."
                              : editingId
                                 ? "Update Project"
                                 : "Create Project"}
                        </button>
                     </div>
                  </form>
               </div>
            </div>
         )}
      </div>
   );
}


