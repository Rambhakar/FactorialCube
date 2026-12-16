
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
   Save,
   Globe,
   Building2,
   Share2,
   Search,
   Clock,
   ShieldAlert,
   RefreshCw,
   Image as ImageIcon,
   Settings as SettingsIcon,
   CheckCircle2,
   AlertCircle,
   Loader2,
} from "lucide-react";

type SettingsData = {
   siteName: string;
   tagline: string;
   siteDescription: string;
   logoUrl: string;
   faviconUrl: string;
   companyName: string;
   email: string;
   phone: string;
   alternatePhone: string;
   address: string;
   city: string;
   state: string;
   country: string;
   postalCode: string;
   gstin: string;
   socialLinks: {
      facebook: string;
      instagram: string;
      linkedin: string;
      youtube: string;
      twitter: string;
      whatsapp: string;
   };
   seo: {
      metaTitle: string;
      metaDescription: string;
      metaKeywords: string[];
      ogImage: string;
   };
   businessHours: {
      days: string[];
      openingTime: string;
      closingTime: string;
      isOpen: boolean;
   };
   currency: string;
   timezone: string;
   maintenanceMode: boolean;
   maintenanceMessage: string;
};

const initialSettings: SettingsData = {
   siteName: "FactorialCube",
   tagline: "",
   siteDescription: "",
   logoUrl: "",
   faviconUrl: "",
   companyName: "FactorialCube",
   email: "",
   phone: "",
   alternatePhone: "",
   address: "",
   city: "",
   state: "",
   country: "India",
   postalCode: "",
   gstin: "",
   socialLinks: {
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      twitter: "",
      whatsapp: "",
   },
   seo: {
      metaTitle: "",
      metaDescription: "",
      metaKeywords: [],
      ogImage: "",
   },
   businessHours: {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      openingTime: "09:00",
      closingTime: "18:00",
      isOpen: true,
   },
   currency: "INR",
   timezone: "Asia/Kolkata",
   maintenanceMode: false,
   maintenanceMessage: "Website is temporarily under maintenance.",
};

const API_BASE =
   import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

const DAYS = [
   "Monday",
   "Tuesday",
   "Wednesday",
   "Thursday",
   "Friday",
   "Saturday",
   "Sunday",
];

const sections = [
   { id: "general", label: "General", icon: Globe },
   { id: "company", label: "Company", icon: Building2 },
   { id: "social", label: "Social Links", icon: Share2 },
   { id: "seo", label: "SEO Settings", icon: Search },
   { id: "hours", label: "Business Hours", icon: Clock },
   { id: "maintenance", label: "Maintenance", icon: ShieldAlert },
];

export default function Settings() {
   const [settings, setSettings] = useState<SettingsData>(initialSettings);
   const [activeSection, setActiveSection] = useState("general");
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");
   const [keywordInput, setKeywordInput] = useState("");

   const getToken = () => localStorage.getItem("fc_access_token");

   const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
      const token = getToken();

      if (!token) {
         throw new Error("Authentication token nahi mila. Please login again.");
      }

      const response = await fetch(`${API_BASE}${endpoint}`, {
         ...options,
         headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers,
         },
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || result?.success === false) {
         throw new Error(
            result?.message || `Request failed (${response.status})`
         );
      }

      return result;
   };

   const fetchSettings = async () => {
      try {
         setLoading(true);
         setError("");

         const result = await apiRequest("/settings", {
            method: "GET",
         });

         if (result.data) {
            const data = result.data;

            setSettings({
               ...initialSettings,
               ...data,
               socialLinks: {
                  ...initialSettings.socialLinks,
                  ...data.socialLinks,
               },
               seo: {
                  ...initialSettings.seo,
                  ...data.seo,
                  metaKeywords: data.seo?.metaKeywords || [],
               },
               businessHours: {
                  ...initialSettings.businessHours,
                  ...data.businessHours,
               },
            });
         }
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Settings load nahi hui."
         );
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchSettings();
   }, []);

   const updateField = (field: keyof SettingsData, value: any) => {
      setSettings((prev) => ({
         ...prev,
         [field]: value,
      }));
   };

   const updateNestedField = (
      section: "socialLinks" | "seo" | "businessHours",
      field: string,
      value: any
   ) => {
      setSettings((prev) => ({
         ...prev,
         [section]: {
            ...prev[section],
            [field]: value,
         },
      }));
   };

   const toggleDay = (day: string) => {
      const current = settings.businessHours.days;

      updateNestedField(
         "businessHours",
         "days",
         current.includes(day)
            ? current.filter((item) => item !== day)
            : [...current, day]
      );
   };

   const addKeyword = () => {
      const keyword = keywordInput.trim();

      if (!keyword) return;

      if (settings.seo.metaKeywords.includes(keyword)) {
         setKeywordInput("");
         return;
      }

      updateNestedField("seo", "metaKeywords", [
         ...settings.seo.metaKeywords,
         keyword,
      ]);

      setKeywordInput("");
   };

   const removeKeyword = (keyword: string) => {
      updateNestedField(
         "seo",
         "metaKeywords",
         settings.seo.metaKeywords.filter((item) => item !== keyword)
      );
   };

   const saveSettings = async () => {
      try {
         setSaving(true);
         setError("");
         setSuccess("");

         const payload = {
            ...settings,
            metaKeywords: undefined,
            seo: {
               ...settings.seo,
               metaKeywords: settings.seo.metaKeywords,
            },
         };

         delete (payload as any).createdAt;
         delete (payload as any).updatedAt;
         delete (payload as any)._id;

         const result = await apiRequest("/settings", {
            method: "PATCH",
            body: JSON.stringify(payload),
         });

         if (result.data) {
            setSettings((prev) => ({
               ...prev,
               ...result.data,
               socialLinks: {
                  ...prev.socialLinks,
                  ...result.data.socialLinks,
               },
               seo: {
                  ...prev.seo,
                  ...result.data.seo,
               },
               businessHours: {
                  ...prev.businessHours,
                  ...result.data.businessHours,
               },
            }));
         }

         setSuccess(result.message || "Settings successfully save ho gayi!");
         window.setTimeout(() => setSuccess(""), 4000);
      } catch (err) {
         setError(
            err instanceof Error ? err.message : "Settings save nahi hui."
         );
      } finally {
         setSaving(false);
      }
   };

   const inputClass =
      "w-full rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-amber-500/60";

   const labelClass =
      "mb-2 block text-sm font-medium text-gray-300";

   const cardClass =
      "rounded-2xl border border-white/[0.08] bg-[#171717] p-5 md:p-6";

   const renderInput = (
      label: string,
      value: string,
      onChange: (value: string) => void,
      placeholder = "",
      type = "text"
   ) => (
      <div>
         <label className={labelClass}>{label}</label>
         <input
            type={type}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={inputClass}
         />
      </div>
   );

   const renderTextarea = (
      label: string,
      value: string,
      onChange: (value: string) => void,
      placeholder = "",
      rows = 4
   ) => (
      <div>
         <label className={labelClass}>{label}</label>
         <textarea
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={rows}
            className={`${inputClass} resize-y`}
         />
      </div>
   );

   const renderGeneral = () => (
      <div className="space-y-6">
         <div className={cardClass}>
            <h3 className="mb-5 text-lg font-semibold text-white">
               Website Information
            </h3>

            <div className="grid gap-5 md:grid-cols-2">
               {renderInput("Website Name", settings.siteName, (v) =>
                  updateField("siteName", v), "FactorialCube")}

               {renderInput("Tagline", settings.tagline, (v) =>
                  updateField("tagline", v), "Build. Innovate. Grow.")}

               <div className="md:col-span-2">
                  {renderTextarea(
                     "Website Description",
                     settings.siteDescription,
                     (v) => updateField("siteDescription", v),
                     "Enter website description..."
                  )}
               </div>

               {renderInput("Logo URL", settings.logoUrl, (v) =>
                  updateField("logoUrl", v), "https://example.com/logo.png")}

               {renderInput("Favicon URL", settings.faviconUrl, (v) =>
                  updateField("faviconUrl", v), "https://example.com/favicon.ico")}
            </div>

            {settings.logoUrl && (
               <div className="mt-5 flex items-center gap-4 rounded-xl border border-white/10 bg-black/20 p-4">
                  <img
                     src={settings.logoUrl}
                     alt="Website logo"
                     className="h-14 w-14 rounded-lg object-contain"
                     onError={(e) => {
                        e.currentTarget.style.display = "none";
                     }}
                  />
                  <div>
                     <p className="text-sm font-medium text-white">Logo Preview</p>
                     <p className="text-xs text-gray-500">Website logo URL</p>
                  </div>
               </div>
            )}
         </div>

         <div className={cardClass}>
            <h3 className="mb-5 text-lg font-semibold text-white">
               Regional Preferences
            </h3>

            <div className="grid gap-5 md:grid-cols-2">
               {renderInput("Currency", settings.currency, (v) =>
                  updateField("currency", v.toUpperCase()), "INR")}

               {renderInput("Timezone", settings.timezone, (v) =>
                  updateField("timezone", v), "Asia/Kolkata")}
            </div>
         </div>
      </div>
   );

   const renderCompany = () => (
      <div className={cardClass}>
         <h3 className="mb-5 text-lg font-semibold text-white">
            Company Details
         </h3>

         <div className="grid gap-5 md:grid-cols-2">
            {renderInput("Company Name", settings.companyName, (v) =>
               updateField("companyName", v), "FactorialCube")}

            {renderInput("Email Address", settings.email, (v) =>
               updateField("email", v), "hello@example.com", "email")}

            {renderInput("Phone Number", settings.phone, (v) =>
               updateField("phone", v), "+91 9876543210")}

            {renderInput("Alternate Phone", settings.alternatePhone, (v) =>
               updateField("alternatePhone", v), "+91 9876543210")}

            <div className="md:col-span-2">
               {renderTextarea("Full Address", settings.address, (v) =>
                  updateField("address", v), "Enter company address...", 3)}
            </div>

            {renderInput("City", settings.city, (v) =>
               updateField("city", v), "Jodhpur")}

            {renderInput("State", settings.state, (v) =>
               updateField("state", v), "Rajasthan")}

            {renderInput("Country", settings.country, (v) =>
               updateField("country", v), "India")}

            {renderInput("Postal Code", settings.postalCode, (v) =>
               updateField("postalCode", v), "342001")}

            {renderInput("GSTIN", settings.gstin, (v) =>
               updateField("gstin", v.toUpperCase()), "15-character GSTIN")}
         </div>
      </div>
   );

   const renderSocial = () => (
      <div className={cardClass}>
         <h3 className="mb-5 text-lg font-semibold text-white">
            Social Media Links
         </h3>

         <div className="grid gap-5 md:grid-cols-2">
            {renderInput("Facebook", settings.socialLinks.facebook, (v) =>
               updateNestedField("socialLinks", "facebook", v), "https://facebook.com/...")}

            {renderInput("Instagram", settings.socialLinks.instagram, (v) =>
               updateNestedField("socialLinks", "instagram", v), "https://instagram.com/...")}

            {renderInput("LinkedIn", settings.socialLinks.linkedin, (v) =>
               updateNestedField("socialLinks", "linkedin", v), "https://linkedin.com/...")}

            {renderInput("YouTube", settings.socialLinks.youtube, (v) =>
               updateNestedField("socialLinks", "youtube", v), "https://youtube.com/...")}

            {renderInput("Twitter / X", settings.socialLinks.twitter, (v) =>
               updateNestedField("socialLinks", "twitter", v), "https://x.com/...")}

            {renderInput("WhatsApp Number", settings.socialLinks.whatsapp, (v) =>
               updateNestedField("socialLinks", "whatsapp", v), "+919876543210")}
         </div>
      </div>
   );

   const renderSEO = () => (
      <div className="space-y-6">
         <div className={cardClass}>
            <h3 className="mb-5 text-lg font-semibold text-white">
               Search Engine Optimization
            </h3>

            <div className="space-y-5">
               {renderInput("Meta Title", settings.seo.metaTitle, (v) =>
                  updateNestedField("seo", "metaTitle", v), "FactorialCube | Digital Solutions")}

               <div>
                  {renderTextarea(
                     "Meta Description",
                     settings.seo.metaDescription,
                     (v) => updateNestedField("seo", "metaDescription", v),
                     "Describe your website for search engines...",
                     3
                  )}
                  <p className="mt-1 text-right text-xs text-gray-500">
                     {settings.seo.metaDescription.length}/320 characters
                  </p>
               </div>

               <div>
                  <label className={labelClass}>Meta Keywords</label>
                  <div className="flex gap-2">
                     <input
                        value={keywordInput}
                        onChange={(e) => setKeywordInput(e.target.value)}
                        onKeyDown={(e) => {
                           if (e.key === "Enter") {
                              e.preventDefault();
                              addKeyword();
                           }
                        }}
                        placeholder="Type keyword and press Enter"
                        className={inputClass}
                     />
                     <button
                        type="button"
                        onClick={addKeyword}
                        className="rounded-xl bg-amber-500 px-5 text-sm font-semibold text-black hover:bg-amber-400"
                     >
                        Add
                     </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                     {settings.seo.metaKeywords.map((keyword) => (
                        <span
                           key={keyword}
                           className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300"
                        >
                           {keyword}
                           <button
                              type="button"
                              onClick={() => removeKeyword(keyword)}
                              className="text-amber-300 hover:text-white"
                           >
                              ×
                           </button>
                        </span>
                     ))}
                  </div>
               </div>

               {renderInput("Open Graph Image URL", settings.seo.ogImage, (v) =>
                  updateNestedField("seo", "ogImage", v), "https://example.com/og-image.jpg")}
            </div>
         </div>
      </div>
   );

   const renderHours = () => (
      <div className="space-y-6">
         <div className={cardClass}>
            <div className="mb-5 flex items-center justify-between gap-4">
               <div>
                  <h3 className="text-lg font-semibold text-white">
                     Business Hours
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                     Set your company's working days and timings.
                  </p>
               </div>

               <button
                  type="button"
                  onClick={() =>
                     updateNestedField(
                        "businessHours",
                        "isOpen",
                        !settings.businessHours.isOpen
                     )
                  }
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${settings.businessHours.isOpen
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-red-500/15 text-red-400"
                     }`}
               >
                  {settings.businessHours.isOpen ? "Business Open" : "Business Closed"}
               </button>
            </div>

            <div className="mb-6">
               <label className={labelClass}>Working Days</label>
               <div className="flex flex-wrap gap-2">
                  {DAYS.map((day) => {
                     const selected = settings.businessHours.days.includes(day);

                     return (
                        <button
                           key={day}
                           type="button"
                           onClick={() => toggleDay(day)}
                           className={`rounded-xl border px-4 py-2 text-sm transition ${selected
                                 ? "border-amber-500 bg-amber-500/15 text-amber-300"
                                 : "border-white/10 bg-black/20 text-gray-400 hover:border-white/30"
                              }`}
                        >
                           {day.slice(0, 3)}
                        </button>
                     );
                  })}
               </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
               {renderInput(
                  "Opening Time",
                  settings.businessHours.openingTime,
                  (v) => updateNestedField("businessHours", "openingTime", v),
                  "09:00",
                  "time"
               )}

               {renderInput(
                  "Closing Time",
                  settings.businessHours.closingTime,
                  (v) => updateNestedField("businessHours", "closingTime", v),
                  "18:00",
                  "time"
               )}
            </div>
         </div>
      </div>
   );

   const renderMaintenance = () => (
      <div className={cardClass}>
         <div className="mb-6 flex items-center justify-between gap-4">
            <div>
               <h3 className="text-lg font-semibold text-white">
                  Maintenance Mode
               </h3>
               <p className="mt-1 text-sm text-gray-500">
                  Temporarily show a maintenance page on your website.
               </p>
            </div>

            <button
               type="button"
               onClick={() =>
                  updateField("maintenanceMode", !settings.maintenanceMode)
               }
               className={`relative h-7 w-14 rounded-full transition ${settings.maintenanceMode ? "bg-amber-500" : "bg-gray-700"
                  }`}
               aria-label="Toggle maintenance mode"
            >
               <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${settings.maintenanceMode ? "left-8" : "left-1"
                     }`}
               />
            </button>
         </div>

         <div
            className={`mb-6 rounded-xl border p-4 ${settings.maintenanceMode
                  ? "border-amber-500/30 bg-amber-500/10"
                  : "border-emerald-500/20 bg-emerald-500/5"
               }`}
         >
            <div className="flex items-center gap-3">
               <ShieldAlert
                  size={22}
                  className={
                     settings.maintenanceMode ? "text-amber-400" : "text-emerald-400"
                  }
               />
               <div>
                  <p className="font-semibold text-white">
                     {settings.maintenanceMode
                        ? "Maintenance Mode Enabled"
                        : "Website is Live"}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                     {settings.maintenanceMode
                        ? "Your website visitors may see the maintenance message."
                        : "Your website is operating normally."}
                  </p>
               </div>
            </div>
         </div>

         {renderTextarea(
            "Maintenance Message",
            settings.maintenanceMessage,
            (v) => updateField("maintenanceMessage", v),
            "Website is temporarily under maintenance.",
            4
         )}

         <p className="mt-3 text-xs text-gray-500">
            Note: Backend se setting save hogi. Public website par maintenance page
            dikhane ke liye frontend mein public settings API ka integration bhi
            hona chahiye.
         </p>
      </div>
   );

   const renderActiveSection = () => {
      switch (activeSection) {
         case "company":
            return renderCompany();
         case "social":
            return renderSocial();
         case "seo":
            return renderSEO();
         case "hours":
            return renderHours();
         case "maintenance":
            return renderMaintenance();
         default:
            return renderGeneral();
      }
   };

   if (loading) {
      return (
         <div className="flex min-h-[60vh] items-center justify-center bg-[#101010]">
            <div className="text-center">
               <Loader2 className="mx-auto animate-spin text-amber-500" size={38} />
               <p className="mt-4 text-sm text-gray-400">Loading settings...</p>
            </div>
         </div>
      );
   }

   return (
      <div className="min-h-screen bg-[#101010] px-4 py-6 text-white md:px-7 md:py-8">
         <div className="mx-auto max-w-[1500px]">
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
               <div>
                  <div className="flex items-center gap-3">
                     <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
                        <SettingsIcon size={25} />
                     </div>
                     <div>
                        <h1 className="text-2xl font-bold md:text-3xl">
                           Website Settings
                        </h1>
                        <p className="mt-1 text-sm text-gray-500">
                           Manage your FactorialCube website configuration.
                        </p>
                     </div>
                  </div>
               </div>

               <div className="flex gap-3">
                  <button
                     type="button"
                     onClick={fetchSettings}
                     disabled={saving}
                     className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#1a1a1a] px-4 py-3 text-sm text-gray-300 transition hover:border-amber-500/40"
                  >
                     <RefreshCw size={16} />
                     Refresh
                  </button>

                  <button
                     type="button"
                     onClick={saveSettings}
                     disabled={saving}
                     className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                     {saving ? (
                        <Loader2 size={17} className="animate-spin" />
                     ) : (
                        <Save size={17} />
                     )}
                     {saving ? "Saving..." : "Save Changes"}
                  </button>
               </div>
            </div>

            {error && (
               <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                  <AlertCircle size={19} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
               </div>
            )}

            {success && (
               <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                  <CheckCircle2 size={19} />
                  {success}
               </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
               <aside className="rounded-2xl border border-white/[0.08] bg-[#171717] p-3">
                  <p className="px-3 pb-3 pt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-600">
                     Settings Menu
                  </p>

                  <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
                     {sections.map((section) => {
                        const Icon = section.icon;
                        const active = activeSection === section.id;

                        return (
                           <button
                              key={section.id}
                              type="button"
                              onClick={() => setActiveSection(section.id)}
                              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${active
                                    ? "bg-amber-500/15 font-semibold text-amber-300"
                                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                                 }`}
                           >
                              <Icon size={18} />
                              {section.label}
                           </button>
                        );
                     })}
                  </div>
               </aside>

               <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="min-w-0"
               >
                  <div className="mb-5 flex items-center justify-between">
                     <div>
                        <h2 className="text-xl font-bold">
                           {sections.find((s) => s.id === activeSection)?.label}
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                           Update your website configuration below.
                        </p>
                     </div>
                     <ImageIcon className="text-gray-600" size={22} />
                  </div>

                  {renderActiveSection()}

                  <div className="mt-6 flex justify-end">
                     <button
                        type="button"
                        onClick={saveSettings}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-black transition hover:bg-amber-400 disabled:opacity-60"
                     >
                        {saving ? (
                           <Loader2 size={17} className="animate-spin" />
                        ) : (
                           <Save size={17} />
                        )}
                        {saving ? "Saving..." : "Save Settings"}
                     </button>
                  </div>
               </motion.div>
            </div>
         </div>
      </div>
   );
}
