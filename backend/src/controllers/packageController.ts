
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import Package from "../models/Package.js";
import Subscription from "../models/Subscription.js";

// ==========================================
// VALIDATION
// ==========================================

const packageSchema = z.object({
   name: z.string().trim().min(2).max(150),
   slug: z.string().trim().min(2).max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
   description: z.string().trim().min(2).max(2000),
   category: z.string().trim().min(2).max(100),
   price: z.number().min(0).max(100000000),
   currency: z.string().trim().length(3).optional(),
   billingCycle: z.enum([
      "one_time",
      "monthly",
      "quarterly",
      "yearly",
   ]),
   features: z.array(z.string().trim().min(1).max(300)).max(50).optional(),
   setupFee: z.number().min(0).max(100000000).optional(),
   discount: z.number().min(0).max(100).optional(),
   isPopular: z.boolean().optional(),
   isFeatured: z.boolean().optional(),
   status: z.enum(["active", "inactive", "archived"]).optional(),
   displayOrder: z.number().int().min(0).optional(),
   deliveryDays: z.number().int().min(1).optional(),
   revisions: z.number().int().min(0).optional(),
});

const updatePackageSchema = packageSchema.partial();

// ==========================================
// HELPERS
// ==========================================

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

function getPackageId(req: Request): string {
   return String(req.params.packageId ?? "");
}

// ==========================================
// ADMIN: CREATE PACKAGE
// POST /api/v1/admin/packages
// ==========================================

export async function createPackage(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = packageSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid package details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      const existingPackage = await Package.findOne({
         slug: data.slug,
      }).select("_id");

      if (existingPackage) {
         res.status(409).json({
            success: false,
            message: "A package with this slug already exists.",
         });
         return;
      }

      const newPackage = await Package.create({
         ...data,
         currency: data.currency ?? "INR",
         features: data.features ?? [],
         setupFee: data.setupFee ?? 0,
         discount: data.discount ?? 0,
         isPopular: data.isPopular ?? false,
         isFeatured: data.isFeatured ?? false,
         status: data.status ?? "active",
         displayOrder: data.displayOrder ?? 0,
      });

      res.status(201).json({
         success: true,
         message: "Package created successfully.",
         data: { package: newPackage },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create package error");

      res.status(500).json({
         success: false,
         message: "Unable to create package.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL PACKAGES
// GET /api/v1/admin/packages
// ==========================================

export async function getAllPackages(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};

      const allowedStatuses = ["active", "inactive", "archived"];

      if (typeof req.query.status === "string") {
         if (!allowedStatuses.includes(req.query.status)) {
            res.status(400).json({
               success: false,
               message: "Invalid package status.",
            });
            return;
         }

         filter.status = req.query.status;
      }

      if (typeof req.query.category === "string") {
         filter.category = req.query.category;
      }

      const [packages, total] = await Promise.all([
         Package.find(filter)
            .sort({ displayOrder: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Package.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            packages,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get packages error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve packages.",
      });
   }
}

// ==========================================
// PUBLIC: GET ACTIVE PACKAGES
// GET /api/v1/packages
// ==========================================

export async function getPublicPackages(
   _req: Request,
   res: Response
): Promise<void> {
   try {
      const packages = await Package.find({
         status: "active",
      })
         .select("-__v")
         .sort({ displayOrder: 1, createdAt: -1 })
         .lean();

      res.status(200).json({
         success: true,
         data: { packages },
      });
   } catch (error) {
      res.status(500).json({
         success: false,
         message: "Unable to retrieve available packages.",
      });
   }
}

// ==========================================
// PUBLIC: GET PACKAGE BY SLUG
// GET /api/v1/packages/slug/:slug
// ==========================================

export async function getPublicPackageBySlug(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const slug = String(req.params.slug ?? "").trim().toLowerCase();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
         res.status(400).json({
            success: false,
            message: "Invalid package slug.",
         });
         return;
      }

      const packageData = await Package.findOne({
         slug,
         status: "active",
      }).select("-__v");

      if (!packageData) {
         res.status(404).json({
            success: false,
            message: "Package not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { package: packageData },
      });
   } catch (error) {
      res.status(500).json({
         success: false,
         message: "Unable to retrieve package.",
      });
   }
}

// ==========================================
// ADMIN: GET PACKAGE BY ID
// GET /api/v1/admin/packages/:packageId
// ==========================================

export async function getPackageById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const packageId = getPackageId(req);

      if (!isValidObjectId(packageId)) {
         res.status(400).json({
            success: false,
            message: "Invalid package ID.",
         });
         return;
      }

      const packageData = await Package.findById(packageId);

      if (!packageData) {
         res.status(404).json({
            success: false,
            message: "Package not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { package: packageData },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get package details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve package.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE PACKAGE
// PATCH /api/v1/admin/packages/:packageId
// ==========================================

export async function updatePackage(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const packageId = getPackageId(req);

      if (!isValidObjectId(packageId)) {
         res.status(400).json({
            success: false,
            message: "Invalid package ID.",
         });
         return;
      }

      const parsed = updatePackageSchema.safeParse(req.body);

      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
         res.status(400).json({
            success: false,
            message: "Provide valid package fields to update.",
            errors: parsed.success
               ? undefined
               : parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      if (data.slug) {
         const existing = await Package.findOne({
            slug: data.slug,
            _id: { $ne: packageId },
         }).select("_id");

         if (existing) {
            res.status(409).json({
               success: false,
               message: "Another package already uses this slug.",
            });
            return;
         }
      }

      const updatedPackage = await Package.findByIdAndUpdate(
         packageId,
         { $set: data },
         { new: true, runValidators: true }
      );

      if (!updatedPackage) {
         res.status(404).json({
            success: false,
            message: "Package not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Package updated successfully.",
         data: { package: updatedPackage },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update package error");

      res.status(500).json({
         success: false,
         message: "Unable to update package.",
      });
   }
}

// ==========================================
// ADMIN: DELETE PACKAGE
// DELETE /api/v1/admin/packages/:packageId
// ==========================================

export async function deletePackage(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const packageId = getPackageId(req);

      if (!isValidObjectId(packageId)) {
         res.status(400).json({
            success: false,
            message: "Invalid package ID.",
         });
         return;
      }

      const packageData = await Package.findById(packageId);

      if (!packageData) {
         res.status(404).json({
            success: false,
            message: "Package not found.",
         });
         return;
      }

      const linkedSubscription = await Subscription.exists({
         plan: packageData._id,
      });

      if (linkedSubscription) {
         res.status(409).json({
            success: false,
            message: "This package is linked to subscriptions. Archive it instead of deleting.",
         });
         return;
      }

      await packageData.deleteOne();

      res.status(200).json({
         success: true,
         message: "Package deleted successfully.",
      });
   } catch (error) {
      req.log?.error({ err: error }, "Delete package error");

      res.status(500).json({
         success: false,
         message: "Unable to delete package.",
      });
   }
}
