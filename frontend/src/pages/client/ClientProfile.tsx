
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
   UserRound,
   Mail,
   Phone,
   MapPin,
   Building2,
   Globe,
   Camera,
   Pencil,
   Save,
   X,
   ShieldCheck,
   CalendarDays,
   BriefcaseBusiness,
   CheckCircle2,
   ArrowUpRight,
   Loader2,
   AlertCircle,
} from "lucide-react";

import api, { type ApiResponse } from "../../services/api";

type Profile = {
   name: string;
   email: string;
   phone: string;
   company: string;
   website: string;
   address: string;
   city: string;
   state: string;
   country: string;
   bio: string;
   avatar: string;
   createdAt: string;
};

type ProfileApiResponse = ApiResponse<{
   profile: Profile;
}>;

const emptyProfile: Profile = {
   name: "",
   email: "",
   phone: "",
   company: "",
   website: "",
   address: "",
   city: "",
   state: "",
   country: "",
   bio: "",
   avatar: "",
   createdAt: "",
};

export default function ClientProfile() {
   const navigate = useNavigate();

   const [profile, setProfile] = useState<Profile>(emptyProfile);
   const [originalProfile, setOriginalProfile] =
      useState<Profile>(emptyProfile);

   const [editMode, setEditMode] = useState(false);
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [saved, setSaved] = useState(false);
   const [error, setError] = useState("");
   const [avatarError, setAvatarError] = useState(false);

   // ==========================================
   // LOAD PROFILE FROM BACKEND
   // ==========================================

   async function loadProfile() {
      setLoading(true);
      setError("");

      try {
         const response =
            await api.get<ProfileApiResponse>("/client/profile");

         if (!response.success || !response.data?.profile) {
            throw new Error(
               response.message || "Unable to load your profile."
            );
         }

         const serverProfile: Profile = {
            ...emptyProfile,
            ...response.data.profile,
         };

         setProfile(serverProfile);
         setOriginalProfile(serverProfile);
         setAvatarError(false);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load your profile. Please try again."
         );
      } finally {
         setLoading(false);
      }
   }

   useEffect(() => {
      void loadProfile();
   }, []);

   // ==========================================
   // UPDATE FIELD
   // ==========================================

   const updateField = (field: keyof Profile, value: string) => {
      setProfile((previous) => ({
         ...previous,
         [field]: value,
      }));

      setSaved(false);
   };

   // ==========================================
   // SAVE PROFILE TO BACKEND
   // ==========================================

   async function saveProfile() {
      if (saving) return;

      setError("");

      if (profile.name.trim().length < 2) {
         setError("Please enter your full name.");
         return;
      }

      if (!profile.email.trim()) {
         setError("Please enter your email address.");
         return;
      }

      setSaving(true);

      try {
         const payload = {
            name: profile.name.trim(),
            email: profile.email.trim(),
            phone: profile.phone,
            company: profile.company,
            website: profile.website,
            address: profile.address,
            city: profile.city,
            state: profile.state,
            country: profile.country,
            bio: profile.bio,
            avatar: profile.avatar,
         };

         const response =
            await api.put<ProfileApiResponse>(
               "/client/profile",
               payload
            );

         if (!response.success || !response.data?.profile) {
            throw new Error(
               response.message || "Unable to save your profile."
            );
         }

         const updatedProfile: Profile = {
            ...emptyProfile,
            ...response.data.profile,
         };

         setProfile(updatedProfile);
         setOriginalProfile(updatedProfile);
         setEditMode(false);
         setSaved(true);
         setAvatarError(false);
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to save your profile. Please try again."
         );
      } finally {
         setSaving(false);
      }
   }

   // ==========================================
   // CANCEL EDIT
   // ==========================================

   function cancelEdit() {
      setProfile(originalProfile);
      setEditMode(false);
      setError("");
      setSaved(false);
      setAvatarError(false);
   }

   // ==========================================
   // AVATAR URL
   // ==========================================

   function changeAvatar() {
      const value = window.prompt(
         "Enter your profile image URL:",
         profile.avatar
      );

      if (value === null) return;

      updateField("avatar", value.trim());
      setAvatarError(false);
   }

   const displayedAvatar = profile.avatar && !avatarError
      ? profile.avatar
      : "";

   const initials =
      profile.name
         .trim()
         .split(/\s+/)
         .filter(Boolean)
         .map((part) => part[0])
         .join("")
         .slice(0, 2)
         .toUpperCase() || "U";

   const inputClass =
      "w-full rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm text-[#f5e9dc] outline-none transition placeholder:text-[#705e50] focus:border-[#c58b55] disabled:cursor-not-allowed disabled:opacity-70";

   const fields: {
      label: string;
      key: keyof Profile;
      icon: typeof UserRound;
      placeholder: string;
      type?: string;
   }[] = [
         {
            label: "Full Name",
            key: "name",
            icon: UserRound,
            placeholder: "Your full name",
         },
         {
            label: "Email Address",
            key: "email",
            icon: Mail,
            placeholder: "Your email",
            type: "email",
         },
         {
            label: "Phone Number",
            key: "phone",
            icon: Phone,
            placeholder: "Your phone number",
         },
         {
            label: "Company Name",
            key: "company",
            icon: Building2,
            placeholder: "Your company",
         },
         {
            label: "Website",
            key: "website",
            icon: Globe,
            placeholder: "Your website",
         },
         {
            label: "Address",
            key: "address",
            icon: MapPin,
            placeholder: "Your address",
         },
         {
            label: "City",
            key: "city",
            icon: MapPin,
            placeholder: "Your city",
         },
         {
            label: "State",
            key: "state",
            icon: MapPin,
            placeholder: "Your state",
         },
         {
            label: "Country",
            key: "country",
            icon: Globe,
            placeholder: "Your country",
         },
      ];

   const joinedDate = profile.createdAt
      ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
         day: "numeric",
         month: "long",
         year: "numeric",
      })
      : "Member";

   return (
      <div className="min-h-screen space-y-7 bg-[#17120f] p-4 text-[#f5e9dc] sm:p-7 lg:p-9">

         {/* HEADER */}

         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <div className="flex items-center gap-2 text-xs text-[#8e7968]">
                  <span>Client Portal</span>
                  <span>/</span>
                  <span className="text-[#e5bd88]">My Profile</span>
               </div>

               <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                  My Profile <span className="text-[#c58b55]">.</span>
               </h1>

               <p className="mt-2 text-sm text-[#a99584]">
                  Manage your personal and business information.
               </p>
            </div>

            {!editMode ? (
               <button
                  onClick={() => {
                     setSaved(false);
                     setError("");
                     setEditMode(true);
                  }}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] transition hover:bg-[#e5bd88] disabled:opacity-50"
               >
                  <Pencil size={17} />
                  Edit Profile
               </button>
            ) : (
               <div className="flex gap-2">
                  <button
                     onClick={cancelEdit}
                     disabled={saving}
                     className="flex items-center gap-2 rounded-xl border border-[#49372b] px-4 py-3 text-sm font-semibold text-[#e5bd88]"
                  >
                     <X size={17} />
                     Cancel
                  </button>

                  <button
                     onClick={saveProfile}
                     disabled={saving}
                     className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88] disabled:opacity-60"
                  >
                     {saving ? (
                        <Loader2 size={17} className="animate-spin" />
                     ) : (
                        <Save size={17} />
                     )}
                     {saving ? "Saving..." : "Save Changes"}
                  </button>
               </div>
            )}
         </div>

         {/* ERROR MESSAGE */}

         {error && (
            <motion.div
               initial={{ opacity: 0, y: -8 }}
               animate={{ opacity: 1, y: 0 }}
               role="alert"
               className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
               <span className="flex items-center gap-2">
                  <AlertCircle size={18} />
                  {error}
               </span>

               {!editMode && (
                  <button
                     onClick={() => void loadProfile()}
                     className="shrink-0 font-semibold hover:text-white"
                  >
                     Retry
                  </button>
               )}
            </motion.div>
         )}

         {/* SUCCESS MESSAGE */}

         {saved && (
            <motion.div
               initial={{ opacity: 0, y: -8 }}
               animate={{ opacity: 1, y: 0 }}
               className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-400"
            >
               <CheckCircle2 size={18} />
               Profile updated successfully on the server.
            </motion.div>
         )}

         {/* PROFILE HERO */}

         <motion.section
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl border border-[#60432d] bg-gradient-to-br from-[#49301f] via-[#302116] to-[#211914] p-6 sm:p-8"
         >
            <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-[#e5bd88]/10" />

            {loading ? (
               <div className="flex min-h-32 items-center justify-center gap-3 text-sm text-[#e5bd88]">
                  <Loader2 size={22} className="animate-spin" />
                  Loading your account...
               </div>
            ) : (
               <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="relative mx-auto sm:mx-0">
                     <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-2 border-[#e5bd88]/40 bg-[#c58b55]/15 text-3xl font-black text-[#e5bd88] sm:h-32 sm:w-32">
                        {displayedAvatar ? (
                           <img
                              src={displayedAvatar}
                              alt="Profile"
                              onError={() => setAvatarError(true)}
                              className="h-full w-full object-cover"
                           />
                        ) : (
                           initials
                        )}
                     </div>

                     {editMode && (
                        <button
                           onClick={changeAvatar}
                           className="absolute -bottom-2 -right-2 rounded-xl border-2 border-[#302116] bg-[#c58b55] p-2 text-[#211914] transition hover:bg-[#e5bd88]"
                           title="Change profile photo URL"
                        >
                           <Camera size={17} />
                        </button>
                     )}
                  </div>

                  <div className="flex-1 text-center sm:text-left">
                     <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <h2 className="text-2xl font-black sm:text-3xl">
                           {profile.name || "Your Name"}
                        </h2>

                        <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                           Active Client
                        </span>
                     </div>

                     <p className="mt-2 text-sm text-[#cbb8a6]">
                        {profile.company || "Company not added"}
                     </p>

                     <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-[#bba997] sm:justify-start">
                        <span className="flex items-center gap-2">
                           <Mail size={14} />
                           {profile.email}
                        </span>

                        <span className="flex items-center gap-2">
                           <CalendarDays size={14} />
                           Joined {joinedDate}
                        </span>
                     </div>

                     <p className="mt-3 text-xs text-[#8e7968]">
                        Your account details are loaded directly from the server.
                     </p>
                  </div>

                  <div className="rounded-2xl border border-[#e5bd88]/20 bg-black/10 p-4 text-center">
                     <CrownIcon />
                     <p className="mt-2 text-sm font-bold text-[#e5bd88]">
                        Client
                     </p>
                     <p className="mt-1 text-[10px] text-[#bba997]">
                        Account Type
                     </p>
                  </div>
               </div>
            )}
         </motion.section>

         {/* PROFILE INFORMATION */}

         <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">

            {/* PERSONAL INFORMATION */}

            <div className="rounded-2xl border border-[#38291f] bg-[#211914] p-5 sm:p-7">
               <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-blue-400/10 p-3 text-blue-400">
                     <UserRound size={22} />
                  </div>

                  <div>
                     <h2 className="font-bold">Personal Information</h2>
                     <p className="mt-1 text-xs text-[#8e7968]">
                        Your account and contact details.
                     </p>
                  </div>
               </div>

               {loading ? (
                  <div className="flex items-center gap-2 py-8 text-sm text-[#a99584]">
                     <Loader2 size={18} className="animate-spin" />
                     Loading information...
                  </div>
               ) : (
                  <>
                     <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        {fields.map((field) => (
                           <div key={field.key}>
                              <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#bba997]">
                                 <field.icon
                                    size={14}
                                    className="text-[#c58b55]"
                                 />
                                 {field.label}
                              </label>

                              <input
                                 type={field.type || "text"}
                                 disabled={!editMode}
                                 value={profile[field.key]}
                                 onChange={(e) =>
                                    updateField(field.key, e.target.value)
                                 }
                                 placeholder={field.placeholder}
                                 className={inputClass}
                              />
                           </div>
                        ))}
                     </div>

                     <div className="mt-5">
                        <label className="mb-2 block text-xs font-semibold text-[#bba997]">
                           About / Business Description
                        </label>

                        <textarea
                           rows={4}
                           disabled={!editMode}
                           value={profile.bio}
                           onChange={(e) =>
                              updateField("bio", e.target.value)
                           }
                           placeholder="Tell us about your business..."
                           className={`${inputClass} resize-none`}
                        />
                     </div>

                     {editMode && (
                        <div className="mt-5">
                           <label className="mb-2 block text-xs font-semibold text-[#bba997]">
                              Profile Image URL
                           </label>

                           <input
                              type="url"
                              disabled={saving}
                              value={profile.avatar}
                              onChange={(e) =>
                                 updateField("avatar", e.target.value)
                              }
                              placeholder="https://example.com/profile.jpg"
                              className={inputClass}
                           />
                           <p className="mt-2 text-xs text-[#8e7968]">
                              Enter a public image URL. Direct file uploads are not enabled yet.
                           </p>
                        </div>
                     )}

                     {editMode && (
                        <div className="mt-6 flex justify-end">
                           <button
                              onClick={saveProfile}
                              disabled={saving}
                              className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-6 py-3 text-sm font-bold text-[#211914] hover:bg-[#e5bd88] disabled:opacity-60"
                           >
                              {saving ? (
                                 <Loader2
                                    size={17}
                                    className="animate-spin"
                                 />
                              ) : (
                                 <Save size={17} />
                              )}
                              {saving ? "Saving..." : "Save Profile"}
                           </button>
                        </div>
                     )}
                  </>
               )}
            </div>

            {/* SIDE CARDS */}

            <div className="space-y-5">

               {/* SECURITY */}

               <div className="rounded-2xl border border-[#38291f] bg-[#211914] p-6">
                  <div className="flex items-center gap-3">
                     <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-400">
                        <ShieldCheck size={22} />
                     </div>

                     <div>
                        <h3 className="font-bold">Account Security</h3>
                        <p className="mt-1 text-xs text-[#8e7968]">
                           Keep your account protected.
                        </p>
                     </div>
                  </div>

                  <div className="mt-6 space-y-4">
                     <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-[#bba997]">
                           Email Address
                        </span>
                        <span className="flex items-center gap-1 text-xs text-emerald-400">
                           <CheckCircle2 size={13} />
                           {profile.email ? "Added" : "Not added"}
                        </span>
                     </div>

                     <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-[#bba997]">
                           Phone Number
                        </span>
                        <span className="flex items-center gap-1 text-xs text-emerald-400">
                           {profile.phone ? (
                              <>
                                 <CheckCircle2 size={13} />
                                 Added
                              </>
                           ) : (
                              "Not added"
                           )}
                        </span>
                     </div>
                  </div>

                  <button
                     onClick={() => navigate("/client/settings")}
                     className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#49372b] py-3 text-sm font-semibold text-[#e5bd88] transition hover:bg-[#c58b55]/10"
                  >
                     Security Settings
                     <ArrowUpRight size={16} />
                  </button>
               </div>

               {/* WORKSPACE */}

               <div className="rounded-2xl border border-[#60432d] bg-gradient-to-br from-[#302116] to-[#211914] p-6">
                  <div className="w-fit rounded-xl bg-[#c58b55]/15 p-3 text-[#e5bd88]">
                     <BriefcaseBusiness size={23} />
                  </div>

                  <h3 className="mt-5 font-bold">Your Workspace</h3>

                  <p className="mt-2 text-xs leading-6 text-[#a99584]">
                     Manage your projects, invoices and services from your
                     FactorialCube client workspace.
                  </p>

                  <button
                     onClick={() => navigate("/client/projects")}
                     className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#e5bd88] hover:underline"
                  >
                     View My Projects
                     <ArrowUpRight size={16} />
                  </button>
               </div>

               {/* SUPPORT */}

               <div className="rounded-2xl border border-[#38291f] bg-[#211914] p-6">
                  <div className="flex items-center gap-3">
                     <div className="rounded-xl bg-purple-400/10 p-3 text-purple-400">
                        <Building2 size={22} />
                     </div>

                     <div>
                        <h3 className="font-bold">
                           Need Profile Assistance?
                        </h3>
                        <p className="mt-1 text-xs text-[#8e7968]">
                           Contact our support team.
                        </p>
                     </div>
                  </div>

                  <button
                     onClick={() => navigate("/client/support")}
                     className="mt-5 w-full rounded-xl bg-[#302219] py-3 text-sm font-semibold text-[#e5bd88] hover:bg-[#49301f]"
                  >
                     Contact Support
                  </button>
               </div>
            </div>
         </section>

         <footer className="pb-3 text-center text-xs text-[#705e50]">
            © {new Date().getFullYear()} FactorialCube. Client Portal.
         </footer>
      </div>
   );
}

function CrownIcon() {
   return (
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#c58b55]/15 text-[#e5bd88]">
         <span className="text-xl">♛</span>
      </div>
   );
}
