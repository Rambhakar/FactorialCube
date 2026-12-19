import type { Request, Response } from "express";
import mongoose from "mongoose";

import Setting from "../models/Setting.js";

type PlainObject = Record<string, unknown>;

const TOP_LEVEL_STRING_FIELDS = [
   "siteName",
   "tagline",
   "siteDescription",
   "logoUrl",
   "faviconUrl",
   "companyName",
   "email",
   "phone",
   "alternatePhone",
   "address",
   "city",
   "state",
   "country",
   "postalCode",
   "gstin",
   "currency",
   "timezone",
   "maintenanceMessage",
] as const;

const SOCIAL_FIELDS = [
   "facebook",
   "instagram",
   "linkedin",
   "youtube",
   "twitter",
   "whatsapp",
] as const;

const SEO_STRING_FIELDS = [
   "metaTitle",
   "metaDescription",
   "ogImage",
] as const;

const BUSINESS_HOURS_STRING_FIELDS = ["openingTime", "closingTime"] as const;

function isPlainObject(value: unknown): value is PlainObject {
   return (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
   );
}

function isAdmin(req: Request, res: Response): boolean {
   if (req.user?.role !== "admin") {
      res.status(403).json({
         success: false,
         message: "Admin access required.",
      });
      return false;
   }

   return true;
}

function isDatabaseReady(): boolean {
   return mongoose.connection.readyState === 1;
}

function validateStringFields(
   source: PlainObject,
   fields: readonly string[],
   label: string,
   target: PlainObject
): string | null {
   for (const field of fields) {
      if (!(field in source)) continue;

      const value = source[field];
      if (typeof value !== "string") {
         return `${label}.${field} must be a string.`;
      }

      target[field] = value.trim();
   }

   return null;
}

function sanitizeSettingsPayload(body: unknown):
   | { success: true; data: PlainObject }
   | { success: false; message: string } {
   if (!isPlainObject(body)) {
      return {
         success: false,
         message: "Settings data must be a valid object.",
      };
   }

   const data: PlainObject = {};

   const topLevelError = validateStringFields(
      body,
      [...TOP_LEVEL_STRING_FIELDS],
      "settings",
      data
   );

   if (topLevelError) {
      return { success: false, message: topLevelError };
   }

   if ("maintenanceMode" in body) {
      if (typeof body.maintenanceMode !== "boolean") {
         return {
            success: false,
            message: "maintenanceMode must be true or false.",
         };
      }
      data.maintenanceMode = body.maintenanceMode;
   }

   if ("socialLinks" in body) {
      if (!isPlainObject(body.socialLinks)) {
         return {
            success: false,
            message: "Social links data is invalid.",
         };
      }

      const socialLinks: PlainObject = {};
      const error = validateStringFields(
         body.socialLinks,
         [...SOCIAL_FIELDS],
         "socialLinks",
         socialLinks
      );

      if (error) return { success: false, message: error };
      data.socialLinks = socialLinks;
   }

   if ("seo" in body) {
      if (!isPlainObject(body.seo)) {
         return {
            success: false,
            message: "SEO settings data is invalid.",
         };
      }

      const seo: PlainObject = {};
      const error = validateStringFields(
         body.seo,
         [...SEO_STRING_FIELDS],
         "seo",
         seo
      );

      if (error) return { success: false, message: error };

      if ("metaKeywords" in body.seo) {
         if (
            !Array.isArray(body.seo.metaKeywords) ||
            !body.seo.metaKeywords.every((item) => typeof item === "string")
         ) {
            return {
               success: false,
               message: "seo.metaKeywords must be an array of text values.",
            };
         }

         seo.metaKeywords = body.seo.metaKeywords
            .map((item) => item.trim())
            .filter(Boolean)
            .slice(0, 100);
      }

      data.seo = seo;
   }

   if ("businessHours" in body) {
      if (!isPlainObject(body.businessHours)) {
         return {
            success: false,
            message: "Business hours data is invalid.",
         };
      }

      const businessHours: PlainObject = {};
      const error = validateStringFields(
         body.businessHours,
         [...BUSINESS_HOURS_STRING_FIELDS],
         "businessHours",
         businessHours
      );

      if (error) return { success: false, message: error };

      if ("days" in body.businessHours) {
         if (
            !Array.isArray(body.businessHours.days) ||
            !body.businessHours.days.every((day) => typeof day === "string")
         ) {
            return {
               success: false,
               message: "businessHours.days must be an array of day names.",
            };
         }

         businessHours.days = body.businessHours.days
            .map((day) => day.trim())
            .filter(Boolean);
      }

      if ("isOpen" in body.businessHours) {
         if (typeof body.businessHours.isOpen !== "boolean") {
            return {
               success: false,
               message: "businessHours.isOpen must be true or false.",
            };
         }
         businessHours.isOpen = body.businessHours.isOpen;
      }

      data.businessHours = businessHours;
   }

   return { success: true, data };
}

function mergeSettings(
   current: Record<string, any> | null,
   incoming: PlainObject
): PlainObject {
   const merged: PlainObject = { ...(current ?? {}), ...incoming };

   for (const nestedKey of ["socialLinks", "seo", "businessHours"] as const) {
      if (incoming[nestedKey] !== undefined) {
         const existingNested = isPlainObject(current?.[nestedKey])
            ? current?.[nestedKey] as PlainObject
            : {};
         const incomingNested = isPlainObject(incoming[nestedKey])
            ? incoming[nestedKey] as PlainObject
            : {};

         merged[nestedKey] = {
            ...existingNested,
            ...incomingNested,
         };
      }
   }

   delete merged._id;
   delete merged.__v;
   delete merged.createdAt;
   delete merged.updatedAt;

   return merged;
}

function validateRequiredSettings(data: PlainObject): string | null {
   const requiredFields = [
      ["siteName", "Website name"],
      ["companyName", "Company name"],
      ["email", "Company email"],
      ["phone", "Company phone"],
   ] as const;

   for (const [field, label] of requiredFields) {
      const value = data[field];
      if (typeof value !== "string" || !value.trim()) {
         return `${label} is required. Please complete it in the Company section.`;
      }
   }

   const email = String(data.email).trim();
   if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Please enter a valid company email address.";
   }

   const phone = String(data.phone).trim();
   if (phone.length < 7 || phone.length > 20) {
      return "Please enter a valid company phone number (7 to 20 characters).";
   }

   if (typeof data.currency === "string" && data.currency.length > 3) {
      return "Currency must be a 3-letter code, for example INR.";
   }

   return null;
}

// GET /api/v1/settings
export async function getSettings(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      if (!isDatabaseReady()) {
         res.status(503).json({
            success: false,
            message: "Database is currently unavailable.",
         });
         return;
      }

      const settings = await Setting.findOne().lean();

      res.status(200).json({
         success: true,
         data: settings,
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get website settings error");
      res.status(500).json({
         success: false,
         message: "Unable to load website settings.",
      });
   }
}

// GET /api/v1/settings/public
export async function getPublicSettings(
   _req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseReady()) {
         res.status(503).json({
            success: false,
            message: "Website settings are temporarily unavailable.",
         });
         return;
      }

      const settings = await Setting.findOne()
         .select(
            "siteName tagline siteDescription logoUrl faviconUrl companyName email phone alternatePhone address city state country postalCode socialLinks seo businessHours currency timezone maintenanceMode maintenanceMessage"
         )
         .lean();

      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({
         success: true,
         data: settings,
      });
   } catch (error) {
      res.status(500).json({
         success: false,
         message: "Unable to load public website settings.",
      });
   }
}

// PATCH /api/v1/settings
export async function updateSettings(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      if (!isDatabaseReady()) {
         res.status(503).json({
            success: false,
            message: "Database is currently unavailable.",
         });
         return;
      }

      const parsed = sanitizeSettingsPayload(req.body);
      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: parsed.message,
         });
         return;
      }

      const existingDocument = await Setting.findOne();
      const existingObject = existingDocument
         ? existingDocument.toObject() as Record<string, any>
         : null;

      const merged = mergeSettings(existingObject, parsed.data);
      const requiredError = validateRequiredSettings(merged);

      if (requiredError) {
         res.status(400).json({
            success: false,
            message: requiredError,
         });
         return;
      }

      let savedSettings;

      if (existingDocument) {
         existingDocument.set(merged);
         savedSettings = await existingDocument.save();
      } else {
         savedSettings = await Setting.create(merged);
      }

      res.status(200).json({
         success: true,
         message: "Website settings saved successfully.",
         data: savedSettings.toObject(),
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update website settings error");

      if (error instanceof mongoose.Error.ValidationError) {
         res.status(400).json({
            success: false,
            message: "Settings validation failed. Please check the required fields and values.",
            errors: Object.values(error.errors).map((item) => item.message),
         });
         return;
      }

      if (
         isPlainObject(error) &&
         typeof error.code === "number" &&
         error.code === 11000
      ) {
         res.status(409).json({
            success: false,
            message: "A settings record with this website name already exists.",
         });
         return;
      }

      res.status(500).json({
         success: false,
         message: "Unable to save website settings right now.",
      });
   }
}
