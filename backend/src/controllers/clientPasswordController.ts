import type { Request, Response } from "express";
import { z } from "zod";

import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import { isDatabaseConnected } from "../config/database.js";

const changePasswordSchema = z.object({
   currentPassword: z.string().min(1).max(128),
   newPassword: z.string().min(12).max(128),
});

// ==========================================
// CLIENT CHANGE PASSWORD
// POST /api/v1/client/settings/change-password
// ==========================================

export async function changeClientPassword(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         res.status(503).json({
            success: false,
            message: "Database is currently unavailable.",
         });
         return;
      }

      const clientId = req.user?.id;

      if (!clientId || req.user?.role !== "client") {
         res.status(403).json({
            success: false,
            message: "Client authentication is required.",
         });
         return;
      }

      // Validate request body.

      const parsed = changePasswordSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please provide valid password details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const { currentPassword, newPassword } = parsed.data;

      // Find only the authenticated client.
      // Password is normally excluded from query results.

      const user = await User.findOne({
         _id: clientId,
         role: "client",
      }).select("+password");

      if (!user) {
         res.status(404).json({
            success: false,
            message: "Client account not found.",
         });
         return;
      }

      if (user.status !== "active") {
         res.status(403).json({
            success: false,
            message: "Your account is not active.",
         });
         return;
      }

      // Verify current password using existing User model method.

      const currentPasswordValid =
         await user.comparePassword(currentPassword);

      if (!currentPasswordValid) {
         res.status(400).json({
            success: false,
            message: "Your current password is incorrect.",
         });
         return;
      }

      // Prevent reusing the current password.

      const samePassword =
         await user.comparePassword(newPassword);

      if (samePassword) {
         res.status(400).json({
            success: false,
            message: "New password must be different from your current password.",
         });
         return;
      }

      // Revoke existing refresh sessions before saving the new password.
      // If revocation fails, do not change the password.

      await RefreshToken.updateMany(
         {
            user: user._id,
            revokedAt: null,
         },
         {
            $set: {
               revokedAt: new Date(),
               revocationReason: "security",
            },
         }
      );

      // Existing User model handles password hashing in its save hook.
      // Do not manually hash here, otherwise it may be hashed twice.

      user.password = newPassword;

      await user.save();

      res.setHeader("Cache-Control", "no-store");

      res.status(200).json({
         success: true,
         message:
            "Password changed successfully. Please sign in again on your devices.",
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Client change password error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to change password right now. Please try again.",
      });
   }
}

