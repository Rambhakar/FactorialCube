import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
   Bell,
   ShieldCheck,
   Lock,
   Globe,
   Mail,
   MessageSquare,
   CreditCard,
   FolderKanban,
   Megaphone,
   Eye,
   EyeOff,
   Save,
   KeyRound,
   Smartphone,
   LogOut,
   UserRound,
   ChevronRight,
   CheckCircle2,
   Settings2,
   Loader2,
   AlertCircle,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const card =
   "rounded-2xl border border-[#3b2c22] bg-[#211914] p-5 sm:p-6";

const inputClass =
   "w-full rounded-xl border border-[#49372b] bg-[#17120f] px-4 py-3 text-sm text-[#f4e8dc] outline-none transition focus:border-[#c58b55]";

const labelClass = "mb-2 block text-sm font-medium text-[#d8c2ad]";

type NotificationKey =
   | "email"
   | "projects"
   | "invoices"
   | "support"
   | "marketing";

interface Preferences {
   language: "English" | "Hindi";
   timezone: string;
   dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
   notifications: Record<NotificationKey, boolean>;
}

interface SettingsResponse {
   success: boolean;
   message?: string;
   data?: {
      preferences: Preferences;
   };
}

interface BasicResponse {
   success: boolean;
   message?: string;
}

const defaultPreferences: Preferences = {
   language: "English",
   timezone: "Asia/Kolkata",
   dateFormat: "DD/MM/YYYY",
   notifications: {
      email: true,
      projects: true,
      invoices: true,
      support: true,
      marketing: false,
   },
};

export default function ClientSettings() {
   const navigate = useNavigate();
   const { logout } = useAuth();

   const [preferences, setPreferences] =
      useState<Preferences>(defaultPreferences);

   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [signingOut, setSigningOut] = useState(false);

   const [message, setMessage] = useState("");
   const [error, setError] = useState("");

   const [passwordModal, setPasswordModal] = useState(false);
   const [passwordSaving, setPasswordSaving] = useState(false);

   const [currentPassword, setCurrentPassword] = useState("");
   const [newPassword, setNewPassword] = useState("");
   const [confirmPassword, setConfirmPassword] = useState("");

   const [showPassword, setShowPassword] = useState(false);
   const [showNewPassword, setShowNewPassword] = useState(false);

   const loadSettings = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
         const response = await api.get<SettingsResponse>(
            "/client/settings"
         );

         if (!response.success || !response.data?.preferences) {
            throw new Error(
               response.message || "Unable to load settings."
            );
         }

         setPreferences({
            ...defaultPreferences,
            ...response.data.preferences,
            notifications: {
               ...defaultPreferences.notifications,
               ...response.data.preferences.notifications,
            },
         });
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to load your settings."
         );
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      void loadSettings();
   }, [loadSettings]);

   const updatePreference = (
      key: "language" | "timezone" | "dateFormat",
      value: string
   ) => {
      setPreferences((previous) => ({
         ...previous,
         [key]: value,
      }));
      setMessage("");
   };

   const toggleNotification = (key: NotificationKey) => {
      setPreferences((previous) => ({
         ...previous,
         notifications: {
            ...previous.notifications,
            [key]: !previous.notifications[key],
         },
      }));
      setMessage("");
   };

   const savePreferences = async () => {
      setSaving(true);
      setError("");
      setMessage("");

      try {
         const response = await api.put<BasicResponse>(
            "/client/settings",
            preferences
         );

         if (!response.success) {
            throw new Error(
               response.message || "Unable to save settings."
            );
         }

         setMessage("Your preferences have been saved successfully.");
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to save your preferences."
         );
      } finally {
         setSaving(false);
      }
   };

   const changePassword = async (
      event: FormEvent<HTMLFormElement>
   ) => {
      event.preventDefault();

      setError("");
      setMessage("");

      if (!currentPassword.trim()) {
         setError("Please enter your current password.");
         return;
      }

      if (newPassword.length < 12) {
         setError("New password must contain at least 12 characters.");
         return;
      }

      if (newPassword.length > 128) {
         setError("Password cannot exceed 128 characters.");
         return;
      }

      if (newPassword !== confirmPassword) {
         setError("New password and confirmation do not match.");
         return;
      }

      if (currentPassword === newPassword) {
         setError("New password must be different from current password.");
         return;
      }

      setPasswordSaving(true);

      try {
         const response = await api.post<BasicResponse>(
            "/client/settings/change-password",
            {
               currentPassword,
               newPassword,
            }
         );

         if (!response.success) {
            throw new Error(
               response.message || "Unable to change password."
            );
         }

         setPasswordModal(false);

         setCurrentPassword("");
         setNewPassword("");
         setConfirmPassword("");

         setMessage(
            "Password changed successfully. Please sign in again."
         );

         // Revoke local session and navigate even if logout request fails.
         try {
            await logout();
         } catch (logoutError) {
            console.warn(
               "Logout after password change:",
               logoutError
            );
         }

         navigate("/client-login", { replace: true });
      } catch (err) {
         setError(
            err instanceof Error
               ? err.message
               : "Unable to change password."
         );
      } finally {
         setPasswordSaving(false);
      }
   };

   const handleLogout = async () => {
      setSigningOut(true);

      try {
         await logout();
         navigate("/client/login", { replace: true });
      } finally {
         setSigningOut(false);
      }
   };

   const notificationItems: {
      key: NotificationKey;
      title: string;
      description: string;
      icon: typeof Mail;
   }[] = [
         {
            key: "email",
            title: "Email Notifications",
            description: "Receive important account updates through email.",
            icon: Mail,
         },
         {
            key: "projects",
            title: "Project Updates",
            description: "Get notified about project progress and milestones.",
            icon: FolderKanban,
         },
         {
            key: "invoices",
            title: "Invoices & Payments",
            description: "Receive invoice, payment and billing reminders.",
            icon: CreditCard,
         },
         {
            key: "support",
            title: "Support Messages",
            description: "Get updates when our team replies to your tickets.",
            icon: MessageSquare,
         },
         {
            key: "marketing",
            title: "News & Offers",
            description: "Receive product news, offers and announcements.",
            icon: Megaphone,
         },
      ];

   if (loading) {
      return (
         <div className="flex min-h-[50vh] items-center justify-center text-[#e5bd88]">
            <Loader2 className="animate-spin" size={28} />
            <span className="ml-3 text-sm">Loading your settings...</span>
         </div>
      );
   }

   return (
      <div className="space-y-7 pb-10 text-[#f4e8dc]">
         <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
               <div className="mb-2 flex items-center gap-2 text-sm text-[#c58b55]">
                  <Settings2 size={16} />
                  Client Portal
                  <ChevronRight size={14} />
                  Settings
               </div>

               <h1 className="text-2xl font-bold sm:text-3xl">
                  Account Settings
               </h1>

               <p className="mt-2 text-sm text-[#a99482]">
                  Manage your preferences, notifications and account security.
               </p>
            </div>

            <button
               onClick={savePreferences}
               disabled={saving}
               className="flex items-center justify-center gap-2 rounded-xl bg-[#c58b55] px-5 py-3 text-sm font-semibold text-[#17120f] transition hover:bg-[#e5bd88] disabled:opacity-60"
            >
               {saving ? (
                  <Loader2 size={17} className="animate-spin" />
               ) : (
                  <Save size={17} />
               )}
               Save Changes
            </button>
         </div>

         {error && (
            <div
               role="alert"
               className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
               <AlertCircle size={18} />
               {error}
            </div>
         )}

         {message && (
            <div
               role="status"
               className="flex items-center gap-2 rounded-xl border border-[#547b55] bg-[#243323] p-4 text-sm text-[#b8e3b5]"
            >
               <CheckCircle2 size={18} />
               {message}
            </div>
         )}

         {/* GENERAL PREFERENCES */}
         <section className={card}>
            <div className="mb-6 flex items-center gap-3">
               <div className="rounded-xl bg-[#3b2b20] p-3 text-[#e5bd88]">
                  <Globe size={21} />
               </div>

               <div>
                  <h2 className="font-semibold">General Preferences</h2>
                  <p className="text-xs text-[#a99482]">
                     Customize your portal experience.
                  </p>
               </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
               <div>
                  <label className={labelClass}>Language</label>
                  <select
                     className={inputClass}
                     value={preferences.language}
                     onChange={(event) =>
                        updatePreference("language", event.target.value)
                     }
                  >
                     <option>English</option>
                     <option>Hindi</option>
                  </select>
               </div>

               <div>
                  <label className={labelClass}>Timezone</label>
                  <select
                     className={inputClass}
                     value={preferences.timezone}
                     onChange={(event) =>
                        updatePreference("timezone", event.target.value)
                     }
                  >
                     <option value="Asia/Kolkata">India (GMT +5:30)</option>
                     <option value="Asia/Dubai">Dubai (GMT +4:00)</option>
                     <option value="Europe/London">London</option>
                     <option value="America/New_York">New York</option>
                  </select>
               </div>

               <div>
                  <label className={labelClass}>Date Format</label>
                  <select
                     className={inputClass}
                     value={preferences.dateFormat}
                     onChange={(event) =>
                        updatePreference("dateFormat", event.target.value)
                     }
                  >
                     <option>DD/MM/YYYY</option>
                     <option>MM/DD/YYYY</option>
                     <option>YYYY-MM-DD</option>
                  </select>
               </div>
            </div>
         </section>

         {/* NOTIFICATIONS */}
         <section className={card}>
            <div className="mb-6 flex items-center gap-3">
               <div className="rounded-xl bg-[#3b2b20] p-3 text-[#e5bd88]">
                  <Bell size={21} />
               </div>

               <div>
                  <h2 className="font-semibold">Notification Settings</h2>
                  <p className="text-xs text-[#a99482]">
                     Choose which updates you want to receive.
                  </p>
               </div>
            </div>

            <div className="space-y-1">
               {notificationItems.map((item) => {
                  const Icon = item.icon;

                  return (
                     <div
                        key={item.key}
                        className="flex items-center justify-between gap-4 border-b border-[#3b2c22] py-4 last:border-0"
                     >
                        <div className="flex min-w-0 items-center gap-3">
                           <div className="rounded-xl bg-[#302219] p-3 text-[#c58b55]">
                              <Icon size={19} />
                           </div>

                           <div>
                              <h3 className="text-sm font-medium">
                                 {item.title}
                              </h3>
                              <p className="mt-1 text-xs text-[#a99482]">
                                 {item.description}
                              </p>
                           </div>
                        </div>

                        <button
                           type="button"
                           role="switch"
                           aria-label={item.title}
                           aria-checked={preferences.notifications[item.key]}
                           onClick={() => toggleNotification(item.key)}
                           className={`relative h-6 w-11 shrink-0 rounded-full transition ${preferences.notifications[item.key]
                                 ? "bg-[#c58b55]"
                                 : "bg-[#59483c]"
                              }`}
                        >
                           <span
                              className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${preferences.notifications[item.key]
                                    ? "left-6"
                                    : "left-1"
                                 }`}
                           />
                        </button>
                     </div>
                  );
               })}
            </div>
         </section>

         {/* SECURITY */}
         <section className={card}>
            <div className="mb-6 flex items-center gap-3">
               <div className="rounded-xl bg-[#3b2b20] p-3 text-[#e5bd88]">
                  <ShieldCheck size={21} />
               </div>

               <div>
                  <h2 className="font-semibold">Security & Privacy</h2>
                  <p className="text-xs text-[#a99482]">
                     Keep your account protected.
                  </p>
               </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#49372b] bg-[#17120f] p-4 sm:flex-row sm:items-center">
               <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#302219] p-3 text-[#c58b55]">
                     <KeyRound size={20} />
                  </div>

                  <div>
                     <h3 className="text-sm font-medium">Change Password</h3>
                     <p className="mt-1 text-xs text-[#a99482]">
                        Update your account password securely.
                     </p>
                  </div>
               </div>

               <button
                  onClick={() => {
                     setError("");
                     setMessage("");
                     setPasswordModal(true);
                  }}
                  className="rounded-xl border border-[#c58b55] px-4 py-2.5 text-sm font-medium text-[#e5bd88] transition hover:bg-[#3b2b20]"
               >
                  Change Password
               </button>
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-[#49372b] bg-[#17120f] p-4 sm:flex-row sm:items-center">
               <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#302219] p-3 text-[#c58b55]">
                     <Smartphone size={20} />
                  </div>

                  <div>
                     <h3 className="text-sm font-medium">
                        Two-Factor Authentication
                     </h3>
                     <p className="mt-1 text-xs text-[#a99482]">
                        Two-factor authentication is not enabled on this account yet.
                     </p>
                  </div>
               </div>

               <span className="rounded-lg border border-[#59483c] px-3 py-2 text-xs text-[#a99482]">
                  Not available
               </span>
            </div>
         </section>

         {/* ACCOUNT MANAGEMENT */}
         <section className={card}>
            <div className="mb-5 flex items-center gap-3">
               <div className="rounded-xl bg-[#3b2b20] p-3 text-[#e5bd88]">
                  <UserRound size={21} />
               </div>

               <div>
                  <h2 className="font-semibold">Account Management</h2>
                  <p className="text-xs text-[#a99482]">
                     Manage your profile and account access.
                  </p>
               </div>
            </div>

            <button
               onClick={() => navigate("/client/profile")}
               className="flex w-full items-center justify-between rounded-xl border border-[#49372b] bg-[#17120f] p-4 text-left transition hover:border-[#c58b55]"
            >
               <div>
                  <h3 className="text-sm font-medium">Personal Information</h3>
                  <p className="mt-1 text-xs text-[#a99482]">
                     Edit your name, email and business details.
                  </p>
               </div>

               <ChevronRight size={19} className="text-[#c58b55]" />
            </button>

            <button
               onClick={() => navigate("/client/support")}
               className="mt-3 flex w-full items-center justify-between rounded-xl border border-[#49372b] bg-[#17120f] p-4 text-left transition hover:border-[#c58b55]"
            >
               <div>
                  <h3 className="text-sm font-medium">Need Help?</h3>
                  <p className="mt-1 text-xs text-[#a99482]">
                     Contact the FactorialCube support team.
                  </p>
               </div>

               <ChevronRight size={19} className="text-[#c58b55]" />
            </button>

            <button
               onClick={handleLogout}
               disabled={signingOut}
               className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-60"
            >
               {signingOut ? (
                  <Loader2 size={17} className="animate-spin" />
               ) : (
                  <LogOut size={17} />
               )}
               Sign Out
            </button>
         </section>

         <div className="flex justify-end">
            <button
               onClick={savePreferences}
               disabled={saving}
               className="flex items-center gap-2 rounded-xl bg-[#c58b55] px-6 py-3 text-sm font-semibold text-[#17120f] transition hover:bg-[#e5bd88] disabled:opacity-60"
            >
               {saving ? (
                  <Loader2 size={17} className="animate-spin" />
               ) : (
                  <Save size={17} />
               )}
               {saving ? "Saving..." : "Save Preferences"}
            </button>
         </div>

         {/* CHANGE PASSWORD MODAL */}
         {passwordModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
               <div className="w-full max-w-md rounded-2xl border border-[#49372b] bg-[#211914] p-6 shadow-2xl">
                  <div className="mb-5 flex items-center justify-between">
                     <div>
                        <h2 className="text-xl font-bold">Change Password</h2>
                        <p className="mt-1 text-xs text-[#a99482]">
                           Choose a strong password with at least 12 characters.
                        </p>
                     </div>

                     <button
                        type="button"
                        onClick={() => setPasswordModal(false)}
                        className="rounded-lg px-3 py-2 text-[#a99482] hover:bg-[#302219]"
                     >
                        ✕
                     </button>
                  </div>

                  <form onSubmit={changePassword} className="space-y-4">
                     <div>
                        <label className={labelClass}>Current Password</label>

                        <div className="relative">
                           <input
                              required
                              type={showPassword ? "text" : "password"}
                              value={currentPassword}
                              onChange={(event) =>
                                 setCurrentPassword(event.target.value)
                              }
                              className={inputClass}
                              placeholder="Enter current password"
                              autoComplete="current-password"
                           />

                           <button
                              type="button"
                              onClick={() => setShowPassword((value) => !value)}
                              className="absolute right-4 top-3.5 text-[#a99482]"
                           >
                              {showPassword ? (
                                 <EyeOff size={17} />
                              ) : (
                                 <Eye size={17} />
                              )}
                           </button>
                        </div>
                     </div>

                     <div>
                        <label className={labelClass}>New Password</label>

                        <div className="relative">
                           <input
                              required
                              minLength={12}
                              type={showNewPassword ? "text" : "password"}
                              value={newPassword}
                              onChange={(event) =>
                                 setNewPassword(event.target.value)
                              }
                              className={inputClass}
                              placeholder="Minimum 12 characters"
                              autoComplete="new-password"
                           />

                           <button
                              type="button"
                              onClick={() =>
                                 setShowNewPassword((value) => !value)
                              }
                              className="absolute right-4 top-3.5 text-[#a99482]"
                           >
                              {showNewPassword ? (
                                 <EyeOff size={17} />
                              ) : (
                                 <Eye size={17} />
                              )}
                           </button>
                        </div>
                     </div>

                     <div>
                        <label className={labelClass}>
                           Confirm New Password
                        </label>

                        <input
                           required
                           minLength={12}
                           type="password"
                           value={confirmPassword}
                           onChange={(event) =>
                              setConfirmPassword(event.target.value)
                           }
                           className={inputClass}
                           placeholder="Confirm your new password"
                           autoComplete="new-password"
                        />
                     </div>

                     <button
                        type="submit"
                        disabled={passwordSaving}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c58b55] py-3 font-semibold text-[#17120f] transition hover:bg-[#e5bd88] disabled:opacity-60"
                     >
                        {passwordSaving ? (
                           <Loader2 size={17} className="animate-spin" />
                        ) : (
                           <Lock size={17} />
                        )}
                        {passwordSaving ? "Updating..." : "Update Password"}
                     </button>
                  </form>
               </div>
            </div>
         )}

         <p className="text-center text-xs text-[#806d5e]">
            FactorialCube Client Portal · Settings
         </p>
      </div>
   );
}