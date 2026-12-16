
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import User from "../models/User.js";

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const clientStatusSchema = z.object({
   status: z.enum(["active", "pending", "suspended"]),
});

const createClientSchema = z.object({
   firstName: z.string().trim().min(2).max(50),
   lastName: z.string().trim().min(2).max(50),
   email: z.string().trim().email().max(254),
   password: z.string().min(12).max(128),
   phone: z.string().trim().max(20).optional(),
   companyName: z.string().trim().max(150).optional(),
   status: z.enum(["active", "pending", "suspended"]).default("active"),
});

// ==========================================
// HELPERS
// ==========================================

function isAdmin(req: Request, res: Response): boolean {
   if (!req.user || req.user.role !== "admin") {
      res.status(403).json({
         success: false,
         message: "Admin access is required.",
      });
      return false;
   }

   return true;
}

function escapeRegex(value: string): string {
   return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ==========================================
// ADMIN DASHBOARD
// GET /api/v1/admin/dashboard
// ==========================================

export async function getAdminDashboard(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const [
         totalUsers,
         totalClients,
         activeClients,
         pendingClients,
         suspendedClients,
         totalAdmins,
      ] = await Promise.all([
         User.countDocuments(),
         User.countDocuments({ role: "client" }),
         User.countDocuments({ role: "client", status: "active" }),
         User.countDocuments({ role: "client", status: "pending" }),
         User.countDocuments({ role: "client", status: "suspended" }),
         User.countDocuments({ role: "admin" }),
      ]);

      res.status(200).json({
         success: true,
         message: "Admin dashboard data retrieved successfully.",
         data: {
            overview: {
               totalUsers,
               totalClients,
               totalAdmins,
               activeClients,
               pendingClients,
               suspendedClients,
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Admin dashboard error");

      res.status(500).json({
         success: false,
         message: "Unable to load admin dashboard.",
      });
   }
}

// ==========================================
// CREATE CLIENT
// POST /api/v1/admin/clients
// ==========================================

export async function createClient(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = createClientSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please provide valid client details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const {
         firstName,
         lastName,
         email,
         password,
         phone,
         companyName,
         status,
      } = parsed.data;

      const normalizedEmail = email.toLowerCase();

      const existingUser = await User.findOne({
         email: normalizedEmail,
      }).select("_id");

      if (existingUser) {
         res.status(409).json({
            success: false,
            message: "An account with this email already exists.",
         });
         return;
      }

      const client = await User.create({
         firstName,
         lastName,
         email: normalizedEmail,
         password,
         phone,
         companyName,
         role: "client",
         status,
      });

      res.status(201).json({
         success: true,
         message: "Client created successfully.",
         data: {
            client: {
               id: client._id.toString(),
               firstName: client.firstName,
               lastName: client.lastName,
               email: client.email,
               phone: client.phone,
               companyName: client.companyName,
               role: client.role,
               status: client.status,
               createdAt: client.createdAt,
            },
         },
      });
   } catch (error) {
      const mongoError = error as { code?: number };

      if (mongoError.code === 11000) {
         res.status(409).json({
            success: false,
            message: "An account with this email already exists.",
         });
         return;
      }

      req.log?.error({ err: error }, "Create client error");

      res.status(500).json({
         success: false,
         message: "Unable to create client.",
      });
   }
}

// ==========================================
// GET ALL CLIENTS
// GET /api/v1/admin/clients
// ==========================================

export async function getAllClients(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);

      const limit = Math.min(
         100,
         Math.max(1, Number(req.query.limit) || 10)
      );

      const skip = (page - 1) * limit;

      const search =
         typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

      const status =
         typeof req.query.status === "string"
            ? req.query.status
            : "";

      const filter: Record<string, unknown> = {
         role: "client",
      };

      if (status) {
         const parsedStatus = z
            .enum(["active", "pending", "suspended"])
            .safeParse(status);

         if (!parsedStatus.success) {
            res.status(400).json({
               success: false,
               message: "Invalid client status filter.",
            });
            return;
         }

         filter.status = parsedStatus.data;
      }

      if (search) {
         const safeSearch = new RegExp(escapeRegex(search), "i");

         filter.$or = [
            { firstName: safeSearch },
            { lastName: safeSearch },
            { email: safeSearch },
            { companyName: safeSearch },
         ];
      }

      const [clients, total] = await Promise.all([
         User.find(filter)
            .select(
               "firstName lastName email role status phone companyName avatarUrl lastLoginAt createdAt"
            )
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         User.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         message: "Clients retrieved successfully.",
         data: {
            clients,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
               hasNextPage: skip + clients.length < total,
               hasPreviousPage: page > 1,
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get clients error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve clients.",
      });
   }
}

// ==========================================
// GET SINGLE CLIENT
// GET /api/v1/admin/clients/:clientId
// ==========================================

export async function getClientById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const clientId = String(req.params.clientId ?? "");

      if (!isValidObjectId(clientId)) {
         res.status(400).json({
            success: false,
            message: "Invalid client ID.",
         });
         return;
      }

      const client = await User.findOne({
         _id: clientId,
         role: "client",
      }).select(
         "firstName lastName email role status phone companyName avatarUrl emailVerifiedAt lastLoginAt createdAt updatedAt"
      );

      if (!client) {
         res.status(404).json({
            success: false,
            message: "Client not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Client details retrieved successfully.",
         data: { client },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve client details.",
      });
   }
}

// ==========================================
// UPDATE CLIENT STATUS
// PATCH /api/v1/admin/clients/:clientId/status
// ==========================================

export async function updateClientStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const clientId = String(req.params.clientId ?? "");

      if (!isValidObjectId(clientId)) {
         res.status(400).json({
            success: false,
            message: "Invalid client ID.",
         });
         return;
      }

      const parsed = clientStatusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please provide a valid client status.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const client = await User.findOneAndUpdate(
         {
            _id: clientId,
            role: "client",
         },
         {
            $set: {
               status: parsed.data.status,
            },
         },
         {
            new: true,
            runValidators: true,
         }
      ).select(
         "firstName lastName email role status phone companyName updatedAt"
      );

      if (!client) {
         res.status(404).json({
            success: false,
            message: "Client not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: `Client status updated to ${client.status}.`,
         data: { client },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update client status error");

      res.status(500).json({
         success: false,
         message: "Unable to update client status.",
      });
   }
}
