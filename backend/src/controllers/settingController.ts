
import type { Request, Response } from "express";
import { z } from "zod";

import Setting from "../models/Setting.js";

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const optionalUrl = z.string().trim().url().max(500).optional();

const settingSchema = z.object({
   siteName: z.string().trim().min(2).max(150).optional(),
   tagline: z.string().trim().max(250).optional(),
   siteDescription: z.string().trim().max(1000).optional(),

   logoUrl: z.string().trim().max(2000).optional(),
   faviconUrl: z.string().trim().max(2000).optional(),

   companyName: z.string().trim().min(2).max(200).optional(),
   email: z.string().trim().email().max(254).optional(),
   phone: z.string().trim().min(5).max(20).optional(),
   alternatePhone: z.string().trim().max(20).optional(),

   address: z.string().trim().max(500).optional(),
   city: z.string().trim().max(100).optional(),
   state: z.string().trim().max(100).optional(),
   country: z.string().trim().max(100).optional(),
   postalCode: z.string().trim().max(15).optional(),

   gstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[0-9A-Z]{15}$/)
      .optional(),

   socialLinks: z.object({
      facebook: optionalUrl,
      instagram: optionalUrl,
      linkedin: optionalUrl,
      youtube: optionalUrl,
      twitter: optionalUrl,
      whatsapp: z.string().trim().max(100).optional(),
   }).optional(),

   seo: z.object({
      metaTitle: z.string().trim().max(70).optional(),
      metaDescription: z.string().trim().max(320).optional(),
      metaKeywords: z.array(z.string().trim().max(100)).max(30).optional(),
      ogImage: z.string().trim().max(2000).optional(),
   }).optional(),

   businessHours: z.object({
      days: z.array(z.string().trim().max(20)).max(7).optional(),
      openingTime: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
      closingTime: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
      isOpen: z.boolean().optional(),
   }).optional(),

   currency: z.string().trim().length(3).optional(),
   timezone: z.string().trim().min(3).max(100).optional(),

   maintenanceMode: z.boolean().optional(),
   maintenanceMessage: z.string().trim().max(500).optional(),
}).strict().refine(
   (data) => Object.keys(data).length > 0,
   { message: "At least one setting field is required" }
);

// ==========================================
// GET SETTINGS (ADMIN)
// ==========================================

export async function getSettings(
   _req: Request,
   res: Response
): Promise<void> {
   try {
      const settings = await Setting.findOne().select("-__v").lean();

      res.status(200).json({
         success: true,
         data: settings,
      });
   } catch (error) {
      console.error("Get settings error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch settings",
      });
   }
}

// ==========================================
// GET PUBLIC WEBSITE SETTINGS
// ==========================================

export async function getPublicSettings(
   _req: Request,
   res: Response
): Promise<void> {
   try {
      const settings = await Setting.findOne()
         .select(
            "siteName tagline siteDescription logoUrl faviconUrl companyName email phone alternatePhone address city state country postalCode socialLinks seo businessHours currency timezone"
         )
         .lean();

      res.status(200).json({
         success: true,
         data: settings,
      });
   } catch (error) {
      console.error("Get public settings error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch public settings",
      });
   }
}

// ==========================================
// UPDATE SETTINGS (ADMIN)
// ==========================================

export async function updateSettings(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const validation = settingSchema.safeParse(req.body);

      if (!validation.success) {
         res.status(400).json({
            success: false,
            message: "Invalid settings data",
            errors: validation.error.flatten(),
         });
         return;
      }

      const updateData = validation.data;

      // Keep one settings document for the website.
      const settings = await Setting.findOneAndUpdate(
         {},
         { $set: updateData },
         {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
         }
      ).select("-__v");

      res.status(200).json({
         success: true,
         message: "Settings updated successfully",
         data: settings,
      });
   } catch (error) {
      console.error("Update settings error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to update settings",
      });
   }
}
