import type { Request, Response } from "express";
import { z } from "zod";

import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import ClientPreference from "../models/ClientPreference.js";
import { isDatabaseConnected } from "../config/database.js";

const preferenceSchema = z.object({
   language: z.enum(["English", "Hindi"]),
   timezone: z.string().min(1).max(100),
   dateFormat: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]),
   notifications: z.object({
      email: z.boolean(),
      projects: z.boolean(),
      invoices: z.boolean(),
      support: z.boolean(),
      marketing: z.boolean(),
   }),
});

const passwordSchema = z.object({
   currentPassword: z.string().min(1).max(128),
   newPassword: z.string().min(12).max(128),
});

function getUserId(req: Request): string | null {
   return req.user?.id || null;
}

function unavailable(res: Response) {
   res.status(503).json({
      success: false,
      message: "Database is currently unavailable.",
   });
}

// GET /api/v1/client/settings
export async function getClientSettings(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         unavailable(res);
         return;
      }

      const userId = getUserId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      let preferences = await ClientPreference.findOne({
         user: userId,
      }).lean();

      if (!preferences) {
         const created = await ClientPreference.create({
            user: userId,
         });

         preferences = created.toObject();
      }

      res.setHeader("Cache-Control", "no-store");

      res.status(200).json({
         success: true,
         data: {
            preferences: {
               language: preferences.language,
               timezone: preferences.timezone,
               dateFormat: preferences.dateFormat,
               notifications: preferences.notifications,
            },
         },
      });
   } catch (error) {
      console.error("Get client settings error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to load your settings.",
      });
   }
}

// PUT /api/v1/client/settings
export async function updateClientSettings(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         unavailable(res);
         return;
      }

      const userId = getUserId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const parsed = preferenceSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please provide valid settings.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const preferences = await ClientPreference.findOneAndUpdate(
         { user: userId },
         {
            $set: parsed.data,
            $setOnInsert: { user: userId },
         },
         {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
         }
      ).lean();

      res.status(200).json({
         success: true,
         message: "Settings saved successfully.",
         data: { preferences },
      });
   } catch (error) {
      console.error("Update client settings error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to save your settings.",
      });
   }
}

// POST /api/v1/client/settings/change-password
export async function changeClientPassword(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         unavailable(res);
         return;
      }

      const userId = getUserId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const parsed = passwordSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "New password must contain at least 12 characters.",
         });
         return;
      }

      const { currentPassword, newPassword } = parsed.data;

      if (currentPassword === newPassword) {
         res.status(400).json({
            success: false,
            message: "New password must be different from your current password.",
         });
         return;
      }

      const user = await User.findById(userId).select("+password");

      if (!user) {
         res.status(404).json({
            success: false,
            message: "User account not found.",
         });
         return;
      }

      const isCurrentPasswordValid =
         await user.comparePassword(currentPassword);

      if (!isCurrentPasswordValid) {
         res.status(400).json({
            success: false,
            message: "Your current password is incorrect.",
         });
         return;
      }

      user.password = newPassword;
      await user.save();

      // Revoke all existing refresh sessions for this account.
      await RefreshToken.updateMany(
         {
            user: user._id,
            revokedAt: null,
         },
         {
            $set: {
               revokedAt: new Date(),
               revocationReason: "password_change",
            },
         }
      );

      res.status(200).json({
         success: true,
         message: "Password changed successfully. Please login again.",
      });
   } catch (error) {
      console.error("Change client password error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to change your password right now.",
      });
   }
}