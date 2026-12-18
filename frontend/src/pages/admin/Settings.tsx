import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../../services/api";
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
   Plus,
   X,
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

type AnyRecord = Record<string, unknown>;

const initialSettings: SettingsData = {
   siteName: "FactorialCube",
   tagline: "Build. Innovate. Grow.",
   siteDescription: "Digital solutions that help businesses grow.",
   logoUrl: "/fc-logo.png",
   faviconUrl: "/favicon.ico",
   companyName: "FactorialCube",
   email: "FactorialCube@gmail.com",
   phone: "+91 89554 19560",
   alternatePhone: "",
   address: "",
   city: "Jodhpur",
   state: "Rajasthan",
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
      metaTitle: "FactorialCube | Digital Solutions",
      metaDescription:
         "Digital solutions, websites and software development by FactorialCube.",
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
] as const;

function asRecord(value: unknown): AnyRecord | null {
   return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as AnyRecord)
      : null;
}

function unwrapResponse(value: unknown): AnyRecord {
   let root = asRecord(value) || {};
   const nested = asRecord(root.data);

   // Handles the API wrapper and Axios-style responses.
   if (nested && ("success" in nested || "message" in nested)) {
      root = nested;
   }

   if (root.success === false) {
      throw new Error(
         typeof root.message === "string"
            ? root.message
            : "Settings request failed."
      );
   }

   return root;
}

function normalizeSettings(value: unknown): SettingsData {
   const data = asRecord(value) || {};
   const social = asRecord(data.socialLinks) || {};
   const seo = asRecord(data.seo) || {};
   const hours = asRecord(data.businessHours) || {};

   return {
      ...initialSettings,
      ...(data as Partial<SettingsData>),

      siteName:
         typeof data.siteName === "string"
            ? data.siteName
            : initialSettings.siteName,

      companyName:
         typeof data.companyName === "string"
            ? data.companyName
            : initialSettings.companyName,

      email:
         typeof data.email === "string"
            ? data.email
            : initialSettings.email,

      phone:
         typeof data.phone === "string"
            ? data.phone
            : initialSettings.phone,

      socialLinks: {
         ...initialSettings.socialLinks,
         ...social,
      } as SettingsData["socialLinks"],

      seo: {
         ...initialSettings.seo,
         ...seo,
         metaKeywords: Array.isArray(seo.metaKeywords)
            ? seo.metaKeywords.filter(
               (item): item is string => typeof item === "string"
            )
            : initialSettings.seo.metaKeywords,
      } as SettingsData["seo"],

      businessHours: {
         ...initialSettings.businessHours,
         ...hours,
         days: Array.isArray(hours.days)
            ? hours.days.filter(
               (item): item is string => typeof item === "string"
            )
            : initialSettings.businessHours.days,
      } as SettingsData["businessHours"],

      maintenanceMode:
         typeof data.maintenanceMode === "boolean"
            ? data.maintenanceMode
            : initialSettings.maintenanceMode,
   };
}

function getErrorMessage(error: unknown): string {
   if (error instanceof Error && error.message) {
      return error.message;
   }

   const root = asRecord(error);
   const response = asRecord(root?.response);
   const responseData = asRecord(response?.data);

   if (typeof responseData?.message === "string") {
      return responseData.message;
   }

   if (typeof root?.message === "string") {
      return root.message;
   }

   return "Something went wrong. Please try again.";
}

export default function Settings() {
   const [settings, setSettings] =
      useState<SettingsData>(initialSettings);

   const [activeSection, setActiveSection] =
      useState<string>("general");

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);

   const [error, setError] = useState("");
   const [success, setSuccess] = useState("");

   const [keywordInput, setKeywordInput] = useState("");

   // ==========================================
   // LOAD SETTINGS
   // ==========================================

   const loadSettings = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const response = unwrapResponse(
            await api.get("/settings")
         );

         const data =
            asRecord(response.data) ||
            asRecord(response.settings) ||
            {};

         setSettings(normalizeSettings(data));
      } catch (err) {
         setError(getErrorMessage(err));
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      void loadSettings();
   }, [loadSettings]);

   // ==========================================
   // UPDATE FIELDS
   // ==========================================

   const updateField = <K extends keyof SettingsData>(
      field: K,
      value: SettingsData[K]
   ) => {
      setSettings((previous) => ({
         ...previous,
         [field]: value,
      }));

      setError("");
      setSuccess("");
   };

   const updateNested = (
      section: "socialLinks" | "seo" | "businessHours",
      field: string,
      value: string | string[] | boolean
   ) => {
      setSettings((previous) => ({
         ...previous,
         [section]: {
            ...previous[section],
            [field]: value,
         },
      }));

      setError("");
      setSuccess("");
   };

   // ==========================================
   // SEO KEYWORDS
   // ==========================================

   const addKeyword = () => {
      const keyword = keywordInput.trim();

      if (!keyword) return;

      const alreadyExists = settings.seo.metaKeywords.some(
         (item) => item.toLowerCase() === keyword.toLowerCase()
      );

      if (alreadyExists) {
         setKeywordInput("");
         return;
      }

      updateNested("seo", "metaKeywords", [
         ...settings.seo.metaKeywords,
         keyword,
      ]);

      setKeywordInput("");
   };

   const removeKeyword = (keyword: string) => {
      updateNested(
         "seo",
         "metaKeywords",
         settings.seo.metaKeywords.filter(
            (item) => item !== keyword
         )
      );
   };

   // ==========================================
   // BUSINESS DAYS
   // ==========================================

   const toggleDay = (day: string) => {
      const days = settings.businessHours.days.includes(day)
         ? settings.businessHours.days.filter(
            (item) => item !== day
         )
         : [...settings.businessHours.days, day];

      updateNested("businessHours", "days", days);
   };

   // ==========================================
   // SAVE SETTINGS
   // ==========================================

   const saveSettings = async () => {
      setSaving(true);
      setError("");
      setSuccess("");

      try {
         const email = settings.email.trim().toLowerCase();
         const phone = settings.phone.trim();

         if (!settings.siteName.trim()) {
            throw new Error("Website Name is required.");
         }

         if (!settings.companyName.trim()) {
            throw new Error(
               "Company Name is required. Please complete it in the Company section."
            );
         }

         if (!email) {
            throw new Error(
               "Company Email is required. Please complete it in the Company section."
            );
         }

         if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error(
               "Please enter a valid Company Email address."
            );
         }

         if (phone.length < 7 || phone.length > 20) {
            throw new Error(
               "Please enter a valid Company Phone Number (7 to 20 characters)."
            );
         }

         // Only supported model fields are sent to the backend.
         const payload: SettingsData = {
            siteName: settings.siteName.trim(),
            tagline: settings.tagline.trim(),
            siteDescription: settings.siteDescription.trim(),
            logoUrl: settings.logoUrl.trim(),
            faviconUrl: settings.faviconUrl.trim(),

            companyName: settings.companyName.trim(),
            email,
            phone,
            alternatePhone: settings.alternatePhone.trim(),

            address: settings.address.trim(),
            city: settings.city.trim(),
            state: settings.state.trim(),
            country: settings.country.trim(),
            postalCode: settings.postalCode.trim(),
            gstin: settings.gstin.trim().toUpperCase(),

            socialLinks: {
               facebook: settings.socialLinks.facebook.trim(),
               instagram: settings.socialLinks.instagram.trim(),
               linkedin: settings.socialLinks.linkedin.trim(),
               youtube: settings.socialLinks.youtube.trim(),
               twitter: settings.socialLinks.twitter.trim(),
               whatsapp: settings.socialLinks.whatsapp.trim(),
            },

            seo: {
               metaTitle: settings.seo.metaTitle.trim(),
               metaDescription:
                  settings.seo.metaDescription.trim(),

               metaKeywords: settings.seo.metaKeywords
                  .map((item) => item.trim())
                  .filter(Boolean),

               ogImage: settings.seo.ogImage.trim(),
            },

            businessHours: {
               days: [...settings.businessHours.days],
               openingTime:
                  settings.businessHours.openingTime,
               closingTime:
                  settings.businessHours.closingTime,
               isOpen: settings.businessHours.isOpen,
            },

            currency: settings.currency.trim().toUpperCase(),
            timezone: settings.timezone.trim(),

            maintenanceMode: settings.maintenanceMode,
            maintenanceMessage:
               settings.maintenanceMessage.trim(),
         };

         const response = unwrapResponse(
            await api.patch("/settings", payload)
         );

         const savedData =
            asRecord(response.data) ||
            asRecord(response.settings);

         setSettings(
            normalizeSettings(savedData || payload)
         );

         setSuccess(
            typeof response.message === "string"
               ? response.message
               : "Website settings saved successfully."
         );
      } catch (err) {
         setError(getErrorMessage(err));
      } finally {
         setSaving(false);
      }
   };

   // ==========================================
   // STYLES
   // ==========================================

   const inputClass =
      "w-full rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm text-[#f4e8dc] outline-none transition placeholder:text-[#806d5e] focus:border-[#c58b55] focus:ring-2 focus:ring-[#c58b55]/10";

   const labelClass =
      "mb-2 block text-sm font-medium text-[#d8c2ad]";

   const cardClass =
      "rounded-2xl border border-[#3b2c22] bg-[#211914] p-5 md:p-6";

   // ==========================================
   // REUSABLE INPUT
   // ==========================================

   const input = (
      label: string,
      value: string,
      onChange: (value: string) => void,
      placeholder = "",
      type = "text"
   ) => (
      <label className="block">
         <span className={labelClass}>{label}</span>

         <input
            type={type}
            value={value || ""}
            onChange={(event) =>
               onChange(event.target.value)
            }
            placeholder={placeholder}
            className={inputClass}
         />
      </label>
   );

   const textarea = (
      label: string,
      value: string,
      onChange: (value: string) => void,
      placeholder = "",
      rows = 4
   ) => (
      <label className="block">
         <span className={labelClass}>{label}</span>

         <textarea
            value={value || ""}
            onChange={(event) =>
               onChange(event.target.value)
            }
            placeholder={placeholder}
            rows={rows}
            className={`${inputClass} resize-y`}
         />
      </label>
   );

   // ==========================================
   // GENERAL SECTION
   // ==========================================

   const renderGeneral = () => (
      <div className="space-y-6">
         <section className={cardClass}>
            <h3 className="mb-5 text-lg font-semibold">
               Website Information
            </h3>

            <div className="grid gap-5 md:grid-cols-2">
               {input(
                  "Website Name",
                  settings.siteName,
                  (value) => updateField("siteName", value),
                  "FactorialCube"
               )}

               {input(
                  "Tagline",
                  settings.tagline,
                  (value) => updateField("tagline", value),
                  "Build. Innovate. Grow."
               )}

               <div className="md:col-span-2">
                  {textarea(
                     "Website Description",
                     settings.siteDescription,
                     (value) =>
                        updateField("siteDescription", value),
                     "Enter website description..."
                  )}
               </div>

               {input(
                  "Logo URL",
                  settings.logoUrl,
                  (value) => updateField("logoUrl", value),
                  "https://example.com/logo.png"
               )}

               {input(
                  "Favicon URL",
                  settings.faviconUrl,
                  (value) => updateField("faviconUrl", value),
                  "https://example.com/favicon.ico"
               )}
            </div>

            {settings.logoUrl && (
               <div className="mt-5 flex items-center gap-4 rounded-xl border border-[#49372b] bg-black/20 p-4">
                  <img
                     src={settings.logoUrl}
                     alt="Website logo preview"
                     className="h-14 w-14 rounded-lg object-contain"
                     onError={(event) => {
                        event.currentTarget.style.display = "none";
                     }}
                  />

                  <div>
                     <p className="text-sm font-medium">
                        Logo Preview
                     </p>

                     <p className="text-xs text-[#a99482]">
                        Website logo URL
                     </p>
                  </div>
               </div>
            )}
         </section>

         <section className={cardClass}>
            <h3 className="mb-5 text-lg font-semibold">
               Regional Preferences
            </h3>

            <div className="grid gap-5 md:grid-cols-2">
               {input(
                  "Currency",
                  settings.currency,
                  (value) =>
                     updateField("currency", value.toUpperCase()),
                  "INR"
               )}

               {input(
                  "Timezone",
                  settings.timezone,
                  (value) => updateField("timezone", value),
                  "Asia/Kolkata"
               )}
            </div>
         </section>
      </div>
   );

   // ==========================================
   // COMPANY SECTION
   // ==========================================

   const renderCompany = () => (
      <section className={cardClass}>
         <h3 className="mb-5 text-lg font-semibold">
            Company Details
         </h3>

         <div className="grid gap-5 md:grid-cols-2">
            {input(
               "Company Name *",
               settings.companyName,
               (value) => updateField("companyName", value),
               "FactorialCube"
            )}

            {input(
               "Email Address *",
               settings.email,
               (value) => updateField("email", value),
               "hello@example.com",
               "email"
            )}

            {input(
               "Phone Number *",
               settings.phone,
               (value) => updateField("phone", value),
               "+91 9876543210",
               "tel"
            )}

            {input(
               "Alternate Phone",
               settings.alternatePhone,
               (value) =>
                  updateField("alternatePhone", value),
               "+91 9876543210",
               "tel"
            )}

            <div className="md:col-span-2">
               {textarea(
                  "Full Address",
                  settings.address,
                  (value) => updateField("address", value),
                  "Enter company address...",
                  3
               )}
            </div>

            {input(
               "City",
               settings.city,
               (value) => updateField("city", value),
               "Jodhpur"
            )}

            {input(
               "State",
               settings.state,
               (value) => updateField("state", value),
               "Rajasthan"
            )}

            {input(
               "Country",
               settings.country,
               (value) => updateField("country", value),
               "India"
            )}

            {input(
               "Postal Code",
               settings.postalCode,
               (value) => updateField("postalCode", value),
               "342001"
            )}

            {input(
               "GSTIN",
               settings.gstin,
               (value) =>
                  updateField("gstin", value.toUpperCase()),
               "15-character GSTIN"
            )}
         </div>

         <p className="mt-4 text-xs text-[#a99482]">
            * Company name, email and phone are required to save
            website settings.
         </p>
      </section>
   );

   // ==========================================
   // SOCIAL LINKS
   // ==========================================

   const renderSocial = () => (
      <section className={cardClass}>
         <h3 className="mb-5 text-lg font-semibold">
            Social Media Links
         </h3>

         <div className="grid gap-5 md:grid-cols-2">
            {input(
               "Facebook",
               settings.socialLinks.facebook,
               (value) =>
                  updateNested("socialLinks", "facebook", value),
               "https://facebook.com/..."
            )}

            {input(
               "Instagram",
               settings.socialLinks.instagram,
               (value) =>
                  updateNested("socialLinks", "instagram", value),
               "https://instagram.com/..."
            )}

            {input(
               "LinkedIn",
               settings.socialLinks.linkedin,
               (value) =>
                  updateNested("socialLinks", "linkedin", value),
               "https://linkedin.com/..."
            )}

            {input(
               "YouTube",
               settings.socialLinks.youtube,
               (value) =>
                  updateNested("socialLinks", "youtube", value),
               "https://youtube.com/..."
            )}

            {input(
               "Twitter / X",
               settings.socialLinks.twitter,
               (value) =>
                  updateNested("socialLinks", "twitter", value),
               "https://x.com/..."
            )}

            {input(
               "WhatsApp Number",
               settings.socialLinks.whatsapp,
               (value) =>
                  updateNested("socialLinks", "whatsapp", value),
               "+919876543210",
               "tel"
            )}
         </div>
      </section>
   );

   // ==========================================
   // SEO SECTION
   // ==========================================

   const renderSEO = () => (
      <div className="space-y-6">
         <section className={cardClass}>
            <h3 className="mb-5 text-lg font-semibold">
               Search Engine Optimization
            </h3>

            <div className="space-y-5">
               {input(
                  "Meta Title",
                  settings.seo.metaTitle,
                  (value) =>
                     updateNested("seo", "metaTitle", value),
                  "FactorialCube | Digital Solutions"
               )}

               <div>
                  {textarea(
                     "Meta Description",
                     settings.seo.metaDescription,
                     (value) =>
                        updateNested(
                           "seo",
                           "metaDescription",
                           value
                        ),
                     "Describe your website for search engines...",
                     3
                  )}

                  <p className="mt-1 text-right text-xs text-[#a99482]">
                     {settings.seo.metaDescription.length}/320 characters
                  </p>
               </div>

               <div>
                  <label className={labelClass}>
                     Meta Keywords
                  </label>

                  <div className="flex gap-2">
                     <input
                        value={keywordInput}
                        onChange={(event) =>
                           setKeywordInput(event.target.value)
                        }
                        onKeyDown={(event) => {
                           if (event.key === "Enter") {
                              event.preventDefault();
                              addKeyword();
                           }
                        }}
                        placeholder="Type keyword and press Enter"
                        className={inputClass}
                     />

                     <button
                        type="button"
                        onClick={addKeyword}
                        className="flex shrink-0 items-center gap-2 rounded-xl bg-[#c58b55] px-4 text-sm font-semibold text-[#17120f] hover:bg-[#e5bd88]"
                     >
                        <Plus size={16} />
                        Add
                     </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                     {settings.seo.metaKeywords.map((keyword) => (
                        <span
                           key={keyword}
                           className="flex items-center gap-2 rounded-lg border border-[#c58b55]/20 bg-[#c58b55]/10 px-3 py-2 text-xs text-[#e5bd88]"
                        >
                           {keyword}

                           <button
                              type="button"
                              aria-label={`Remove ${keyword}`}
                              onClick={() => removeKeyword(keyword)}
                           >
                              <X size={13} />
                           </button>
                        </span>
                     ))}
                  </div>
               </div>

               {input(
                  "Open Graph Image URL",
                  settings.seo.ogImage,
                  (value) =>
                     updateNested("seo", "ogImage", value),
                  "https://example.com/og-image.jpg"
               )}
            </div>
         </section>
      </div>
   );

   // ==========================================
   // BUSINESS HOURS
   // ==========================================

   const renderHours = () => (
      <section className={cardClass}>
         <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <h3 className="text-lg font-semibold">
                  Business Hours
               </h3>

               <p className="mt-1 text-sm text-[#a99482]">
                  Set your company's working days and timings.
               </p>
            </div>

            <button
               type="button"
               onClick={() =>
                  updateNested(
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
               {settings.businessHours.isOpen
                  ? "Business Open"
                  : "Business Closed"}
            </button>
         </div>

         <div className="mb-6">
            <label className={labelClass}>
               Working Days
            </label>

            <div className="flex flex-wrap gap-2">
               {DAYS.map((day) => {
                  const selected =
                     settings.businessHours.days.includes(day);

                  return (
                     <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-xl border px-4 py-2 text-sm transition ${selected
                              ? "border-[#c58b55] bg-[#c58b55]/15 text-[#e5bd88]"
                              : "border-[#49372b] bg-[#17120f] text-[#a99482] hover:border-[#c58b55]/50"
                           }`}
                     >
                        {day.slice(0, 3)}
                     </button>
                  );
               })}
            </div>
         </div>

         <div className="grid gap-5 md:grid-cols-2">
            {input(
               "Opening Time",
               settings.businessHours.openingTime,
               (value) =>
                  updateNested("businessHours", "openingTime", value),
               "09:00",
               "time"
            )}

            {input(
               "Closing Time",
               settings.businessHours.closingTime,
               (value) =>
                  updateNested("businessHours", "closingTime", value),
               "18:00",
               "time"
            )}
         </div>
      </section>
   );

   // ==========================================
   // MAINTENANCE
   // ==========================================

   const renderMaintenance = () => (
      <section className={cardClass}>
         <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <h3 className="text-lg font-semibold">
                  Maintenance Mode
               </h3>

               <p className="mt-1 text-sm text-[#a99482]">
                  Temporarily show a maintenance page on your website.
               </p>
            </div>

            <button
               type="button"
               role="switch"
               aria-checked={settings.maintenanceMode}
               aria-label="Toggle maintenance mode"
               onClick={() =>
                  updateField(
                     "maintenanceMode",
                     !settings.maintenanceMode
                  )
               }
               className={`relative h-7 w-14 rounded-full transition ${settings.maintenanceMode
                     ? "bg-[#c58b55]"
                     : "bg-[#59483c]"
                  }`}
            >
               <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${settings.maintenanceMode
                        ? "left-8"
                        : "left-1"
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
                     settings.maintenanceMode
                        ? "text-amber-400"
                        : "text-emerald-400"
                  }
               />

               <div>
                  <p className="font-semibold">
                     {settings.maintenanceMode
                        ? "Maintenance Mode Enabled"
                        : "Website is Live"}
                  </p>

                  <p className="mt-1 text-xs text-[#a99482]">
                     {settings.maintenanceMode
                        ? "Visitors may see the maintenance message."
                        : "Your website is operating normally."}
                  </p>
               </div>
            </div>
         </div>

         {textarea(
            "Maintenance Message",
            settings.maintenanceMessage,
            (value) =>
               updateField("maintenanceMessage", value),
            "Website is temporarily under maintenance.",
            4
         )}

         <p className="mt-3 text-xs text-[#a99482]">
            Public maintenance page display also requires the public
            website to read and apply this setting.
         </p>
      </section>
   );

   // ==========================================
   // ACTIVE SECTION
   // ==========================================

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

   // ==========================================
   // LOADING
   // ==========================================

   if (loading) {
      return (
         <div className="flex min-h-[60vh] items-center justify-center bg-[#17120f] text-[#e5bd88]">
            <div className="text-center">
               <Loader2
                  className="mx-auto animate-spin"
                  size={36}
               />

               <p className="mt-4 text-sm text-[#a99482]">
                  Loading website settings...
               </p>
            </div>
         </div>
      );
   }

   // ==========================================
   // MAIN UI
   // ==========================================

   return (
      <div className="min-h-screen bg-[#17120f] px-4 py-6 text-[#f4e8dc] md:px-7 md:py-8">
         <div className="mx-auto max-w-[1500px]">

            {/* HEADER */}

            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
               <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#c58b55]/10 p-3 text-[#e5bd88]">
                     <SettingsIcon size={25} />
                  </div>

                  <div>
                     <h1 className="text-2xl font-bold md:text-3xl">
                        Website Settings
                     </h1>

                     <p className="mt-1 text-sm text-[#a99482]">
                        Manage your FactorialCube website configuration.
                     </p>
                  </div>
               </div>

               <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                     type="button"
                     onClick={() => void loadSettings()}
                     disabled={saving || loading}
                     className="flex items-center justify-center gap-2 rounded-xl border border-[#49372b] bg-[#211914] px-4 py-3 text-sm text-[#d8c2ad] transition hover:border-[#c58b55]/50 disabled:opacity-50"
                  >
                     <RefreshCw size={16} />
                     Refresh
                  </button>

                  <button
                     type="button"
                     onClick={() => void saveSettings()}
                     disabled={saving}
                     className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#17120f] transition hover:bg-[#e5bd88] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                     {saving ? (
                        <Loader2
                           size={17}
                           className="animate-spin"
                        />
                     ) : (
                        <Save size={17} />
                     )}

                     {saving ? "Saving..." : "Save Changes"}
                  </button>
               </div>
            </div>

            {/* ERROR */}

            {error && (
               <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-300"
               >
                  <AlertCircle
                     size={19}
                     className="mt-0.5 shrink-0"
                  />

                  <span>{error}</span>
               </div>
            )}

            {/* SUCCESS */}

            {success && (
               <div
                  role="status"
                  className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
               >
                  <CheckCircle2 size={19} />
                  {success}
               </div>
            )}

            {/* CONTENT */}

            <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">

               {/* SIDEBAR */}

               <aside className="rounded-2xl border border-[#3b2c22] bg-[#211914] p-3">
                  <p className="px-3 pb-3 pt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#806d5e]">
                     Settings Menu
                  </p>

                  <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
                     {sections.map((section) => {
                        const Icon = section.icon;
                        const active =
                           activeSection === section.id;

                        return (
                           <button
                              key={section.id}
                              type="button"
                              onClick={() =>
                                 setActiveSection(section.id)
                              }
                              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${active
                                    ? "bg-[#c58b55]/15 font-semibold text-[#e5bd88]"
                                    : "text-[#a99482] hover:bg-white/5 hover:text-white"
                                 }`}
                           >
                              <Icon size={18} />
                              {section.label}
                           </button>
                        );
                     })}
                  </div>
               </aside>

               {/* SETTINGS PANEL */}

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
                           {
                              sections.find(
                                 (item) => item.id === activeSection
                              )?.label
                           }
                        </h2>

                        <p className="mt-1 text-xs text-[#a99482]">
                           Update your website configuration below.
                        </p>
                     </div>

                     <ImageIcon
                        className="text-[#806d5e]"
                        size={22}
                     />
                  </div>

                  {renderActiveSection()}

                  <div className="mt-6 flex justify-end">
                     <button
                        type="button"
                        onClick={() => void saveSettings()}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-6 py-3 text-sm font-bold text-[#17120f] transition hover:bg-[#e5bd88] disabled:opacity-60"
                     >
                        {saving ? (
                           <Loader2
                              size={17}
                              className="animate-spin"
                           />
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