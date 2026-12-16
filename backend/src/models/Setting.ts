
import {
   Schema,
   model,
   models,
   type Model,
} from "mongoose";

export interface ISetting {
   siteName: string;
   tagline?: string;
   siteDescription?: string;

   logoUrl?: string;
   faviconUrl?: string;

   companyName: string;
   email: string;
   phone: string;
   alternatePhone?: string;

   address?: string;
   city?: string;
   state?: string;
   country?: string;
   postalCode?: string;

   gstin?: string;

   socialLinks?: {
      facebook?: string;
      instagram?: string;
      linkedin?: string;
      youtube?: string;
      twitter?: string;
      whatsapp?: string;
   };

   seo?: {
      metaTitle?: string;
      metaDescription?: string;
      metaKeywords?: string[];
      ogImage?: string;
   };

   businessHours?: {
      days?: string[];
      openingTime?: string;
      closingTime?: string;
      isOpen?: boolean;
   };

   currency: string;
   timezone: string;

   maintenanceMode: boolean;
   maintenanceMessage?: string;

   createdAt: Date;
   updatedAt: Date;
}

type SettingModel = Model<ISetting>;

const settingSchema = new Schema<ISetting, SettingModel>(
   {
      siteName: {
         type: String,
         required: true,
         trim: true,
         maxlength: 150,
         default: "FactorialCube",
      },

      tagline: {
         type: String,
         trim: true,
         maxlength: 250,
      },

      siteDescription: {
         type: String,
         trim: true,
         maxlength: 1000,
      },

      logoUrl: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      faviconUrl: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      companyName: {
         type: String,
         required: true,
         trim: true,
         maxlength: 200,
         default: "FactorialCube",
      },

      email: {
         type: String,
         required: true,
         trim: true,
         lowercase: true,
         maxlength: 254,
      },

      phone: {
         type: String,
         required: true,
         trim: true,
         maxlength: 20,
      },

      alternatePhone: {
         type: String,
         trim: true,
         maxlength: 20,
      },

      address: {
         type: String,
         trim: true,
         maxlength: 500,
      },

      city: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      state: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      country: {
         type: String,
         trim: true,
         maxlength: 100,
         default: "India",
      },

      postalCode: {
         type: String,
         trim: true,
         maxlength: 15,
      },

      gstin: {
         type: String,
         trim: true,
         uppercase: true,
         maxlength: 15,
      },

      socialLinks: {
         facebook: { type: String, trim: true, maxlength: 500 },
         instagram: { type: String, trim: true, maxlength: 500 },
         linkedin: { type: String, trim: true, maxlength: 500 },
         youtube: { type: String, trim: true, maxlength: 500 },
         twitter: { type: String, trim: true, maxlength: 500 },
         whatsapp: { type: String, trim: true, maxlength: 100 },
      },

      seo: {
         metaTitle: {
            type: String,
            trim: true,
            maxlength: 70,
         },

         metaDescription: {
            type: String,
            trim: true,
            maxlength: 320,
         },

         metaKeywords: {
            type: [String],
            default: [],
         },

         ogImage: {
            type: String,
            trim: true,
            maxlength: 2000,
         },
      },

      businessHours: {
         days: {
            type: [String],
            default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
         },

         openingTime: {
            type: String,
            trim: true,
            default: "09:00",
         },

         closingTime: {
            type: String,
            trim: true,
            default: "18:00",
         },

         isOpen: {
            type: Boolean,
            default: true,
         },
      },

      currency: {
         type: String,
         uppercase: true,
         trim: true,
         default: "INR",
         maxlength: 3,
      },

      timezone: {
         type: String,
         trim: true,
         default: "Asia/Kolkata",
         maxlength: 100,
      },

      maintenanceMode: {
         type: Boolean,
         default: false,
      },

      maintenanceMessage: {
         type: String,
         trim: true,
         maxlength: 500,
         default: "Website is temporarily under maintenance.",
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
   }
);

// Only one global settings document
settingSchema.index(
   { siteName: 1 },
   { unique: true }
);

const Setting =
   (models.Setting as SettingModel) ||
   model<ISetting>("Setting", settingSchema);

export default Setting;

