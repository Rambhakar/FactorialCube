
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";

import Project from "../models/Project.js";
import User from "../models/User.js";

// ==========================================
// TYPES
// ==========================================

type ProfileInput = {
   name?: unknown;
   email?: unknown;
   phone?: unknown;
   company?: unknown;
   website?: unknown;
   address?: unknown;
   city?: unknown;
   state?: unknown;
   country?: unknown;
   bio?: unknown;
   avatar?: unknown;
};

type ProfileRecord = {
   firstName: string;
   lastName: string;
   email: string;
   phone?: string;
   companyName?: string;
   website?: string;
   address?: string;
   city?: string;
   state?: string;
   country?: string;
   bio?: string;
   avatarUrl?: string;
   emailVerifiedAt?: Date | null;
   createdAt: Date;
};

// ==========================================
// PROFILE RESPONSE FORMAT
// ==========================================

function formatProfile(user: ProfileRecord) {
   return {
      name: `${user.firstName} ${user.lastName}`.trim(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone ?? "",
      company: user.companyName ?? "",
      website: user.website ?? "",
      address: user.address ?? "",
      city: user.city ?? "",
      state: user.state ?? "",
      country: user.country ?? "",
      bio: user.bio ?? "",
      avatar: user.avatarUrl ?? "",
      createdAt: user.createdAt,
   };
}

// ==========================================
// VALIDATION HELPERS
// ==========================================

function isValidEmail(email: string): boolean {
   return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidHttpUrl(value: string): boolean {
   try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
   } catch {
      return false;
   }
}

// ==========================================
// GET MY PROFILE
// GET /api/v1/client/profile
// ==========================================

export async function getMyProfile(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const user = await User.findOne({
         _id: clientId,
         role: "client",
      })
         .select(
            "firstName lastName email phone companyName website address city state country bio avatarUrl createdAt"
         )
         .lean();

      if (!user) {
         res.status(404).json({
            success: false,
            message: "Profile not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Profile retrieved successfully.",
         data: {
            profile: formatProfile(user),
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Get client profile error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to retrieve your profile.",
      });
   }
}

// ==========================================
// UPDATE MY PROFILE
// PUT /api/v1/client/profile
// ==========================================

export async function updateMyProfile(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const body = (req.body ?? {}) as ProfileInput;

      const update: Record<string, unknown> = {};

      // --------------------------------------
      // NAME VALIDATION
      // --------------------------------------

      if (body.name !== undefined) {
         if (
            typeof body.name !== "string" ||
            body.name.trim().length < 2
         ) {
            res.status(400).json({
               success: false,
               message: "Please enter a valid name.",
            });
            return;
         }

         const nameParts = body.name.trim().split(/\s+/);
         const firstName = nameParts[0] ?? "";
         const lastName = nameParts.slice(1).join(" ") || firstName;

         if (
            firstName.length < 2 ||
            firstName.length > 50 ||
            lastName.length < 2 ||
            lastName.length > 50
         ) {
            res.status(400).json({
               success: false,
               message: "Name must contain valid first and last names.",
            });
            return;
         }

         update.firstName = firstName;
         update.lastName = lastName;
      }

      // --------------------------------------
      // EMAIL VALIDATION
      // --------------------------------------

      if (body.email !== undefined) {
         if (
            typeof body.email !== "string" ||
            body.email.trim().length > 254 ||
            !isValidEmail(body.email.trim())
         ) {
            res.status(400).json({
               success: false,
               message: "Please enter a valid email address.",
            });
            return;
         }

         const email = body.email.trim().toLowerCase();

         const existingEmail = await User.findOne({
            email,
            _id: { $ne: clientId },
         })
            .select("_id")
            .lean();

         if (existingEmail) {
            res.status(409).json({
               success: false,
               message: "This email is already registered.",
            });
            return;
         }

         const currentUser = await User.findById(clientId)
            .select("email")
            .lean();

         if (!currentUser) {
            res.status(404).json({
               success: false,
               message: "Profile not found.",
            });
            return;
         }

         update.email = email;

         // Changing an email invalidates its previous verification.
         if (currentUser.email !== email) {
            update.emailVerifiedAt = null;
         }
      }

      // --------------------------------------
      // OPTIONAL PROFILE FIELDS
      // --------------------------------------

      const fields: Array<{
         input: keyof ProfileInput;
         database: string;
         maxLength: number;
      }> = [
            { input: "phone", database: "phone", maxLength: 20 },
            { input: "company", database: "companyName", maxLength: 150 },
            { input: "website", database: "website", maxLength: 255 },
            { input: "address", database: "address", maxLength: 300 },
            { input: "city", database: "city", maxLength: 100 },
            { input: "state", database: "state", maxLength: 100 },
            { input: "country", database: "country", maxLength: 100 },
            { input: "bio", database: "bio", maxLength: 1000 },
         ];

      for (const field of fields) {
         const value = body[field.input];

         if (value === undefined) {
            continue;
         }

         if (typeof value !== "string") {
            res.status(400).json({
               success: false,
               message: `Invalid ${field.input} value.`,
            });
            return;
         }

         const cleanValue = value.trim();

         if (cleanValue.length > field.maxLength) {
            res.status(400).json({
               success: false,
               message: `${field.input} exceeds the maximum allowed length.`,
            });
            return;
         }

         update[field.database] = cleanValue;
      }

      // --------------------------------------
      // AVATAR URL VALIDATION
      // --------------------------------------

      if (body.avatar !== undefined) {
         if (
            typeof body.avatar !== "string" ||
            body.avatar.length > 2048
         ) {
            res.status(400).json({
               success: false,
               message: "Invalid avatar value.",
            });
            return;
         }

         const avatar = body.avatar.trim();

         if (avatar && !isValidHttpUrl(avatar)) {
            res.status(400).json({
               success: false,
               message: "Avatar must be a valid HTTP or HTTPS URL.",
            });
            return;
         }

         update.avatarUrl = avatar;
      }

      // --------------------------------------
      // CHECK EMPTY UPDATE
      // --------------------------------------

      if (Object.keys(update).length === 0) {
         res.status(400).json({
            success: false,
            message: "No profile information was provided to update.",
         });
         return;
      }

      // --------------------------------------
      // SAVE PROFILE
      // --------------------------------------

      const updatedUser = await User.findOneAndUpdate(
         {
            _id: clientId,
            role: "client",
         },
         {
            $set: update,
         },
         {
            new: true,
            runValidators: true,
            context: "query",
         }
      )
         .select(
            "firstName lastName email phone companyName website address city state country bio avatarUrl createdAt"
         )
         .lean();

      if (!updatedUser) {
         res.status(404).json({
            success: false,
            message: "Profile not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Profile updated successfully.",
         data: {
            profile: formatProfile(updatedUser),
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Update client profile error"
      );

      if (
         typeof error === "object" &&
         error !== null &&
         "code" in error &&
         error.code === 11000
      ) {
         res.status(409).json({
            success: false,
            message: "This email is already registered.",
         });
         return;
      }

      res.status(500).json({
         success: false,
         message: "Unable to update your profile.",
      });
   }
}

// ==========================================
// GET MY PROJECTS
// GET /api/v1/client/projects
// ==========================================

export async function getMyProjects(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const page = Math.max(
         1,
         Number(req.query.page) || 1
      );

      const limit = Math.min(
         100,
         Math.max(1, Number(req.query.limit) || 10)
      );

      const skip = (page - 1) * limit;

      const [projects, total] = await Promise.all([
         Project.find({ client: clientId })
            .select("-__v")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Project.countDocuments({
            client: clientId,
         }),
      ]);

      res.status(200).json({
         success: true,
         message: "Your projects retrieved successfully.",
         data: {
            projects,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
               hasNextPage: skip + projects.length < total,
               hasPreviousPage: page > 1,
            },
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Get client projects error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to retrieve your projects.",
      });
   }
}

// ==========================================
// GET MY SINGLE PROJECT
// GET /api/v1/client/projects/:projectId
// ==========================================

export async function getMyProjectById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;
      const projectId = String(req.params.projectId ?? "");

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      if (!isValidObjectId(projectId)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID.",
         });
         return;
      }

      const project = await Project.findOne({
         _id: projectId,
         client: clientId,
      }).select("-__v");

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Project details retrieved successfully.",
         data: { project },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Get client project details error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to retrieve project details.",
      });
   }
}

// ==========================================
// CLIENT PROJECT SUMMARY
// GET /api/v1/client/projects/summary
// ==========================================

export async function getMyProjectSummary(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const [
         total,
         pending,
         planning,
         inProgress,
         onHold,
         completed,
         cancelled,
      ] = await Promise.all([
         Project.countDocuments({ client: clientId }),
         Project.countDocuments({ client: clientId, status: "pending" }),
         Project.countDocuments({ client: clientId, status: "planning" }),
         Project.countDocuments({ client: clientId, status: "in-progress" }),
         Project.countDocuments({ client: clientId, status: "on-hold" }),
         Project.countDocuments({ client: clientId, status: "completed" }),
         Project.countDocuments({ client: clientId, status: "cancelled" }),
      ]);

      res.status(200).json({
         success: true,
         message: "Project summary retrieved successfully.",
         data: {
            total,
            pending,
            planning,
            inProgress,
            onHold,
            completed,
            cancelled,
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Client project summary error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to retrieve project summary.",
      });
   }
}
