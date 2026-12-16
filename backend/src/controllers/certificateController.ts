
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import Certificate from "../models/Certificate.js";

// ==========================================
// VALIDATION
// ==========================================

const certificateSchema = z.object({
   title: z.string().trim().min(2).max(200),
   slug: z.string().trim().min(2).max(220)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
   issuingOrganization: z.string().trim().min(2).max(150),
   certificateNumber: z.string().trim().max(150).optional(),
   description: z.string().trim().max(3000).optional(),
   category: z.string().trim().min(2).max(100),
   imageUrl: z.string().url().max(2000),
   credentialUrl: z.string().url().max(2000).optional(),
   issueDate: z.coerce.date(),
   expiryDate: z.coerce.date().optional(),
   isVerified: z.boolean().optional(),
   isFeatured: z.boolean().optional(),
   status: z.enum(["draft", "published", "archived"]).optional(),
   displayOrder: z.number().int().min(0).optional(),
   skills: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
});

const updateCertificateSchema = certificateSchema.partial();

const certificateStatusSchema = z.object({
   status: z.enum(["draft", "published", "archived"]),
});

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

function getCertificateId(req: Request): string {
   return String(req.params.certificateId ?? "");
}

// ==========================================
// ADMIN: CREATE CERTIFICATE
// ==========================================

export async function createCertificate(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = certificateSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      if (data.expiryDate && data.expiryDate <= data.issueDate) {
         res.status(400).json({
            success: false,
            message: "Expiry date must be after issue date.",
         });
         return;
      }

      const existing = await Certificate.findOne({
         slug: data.slug,
      }).select("_id");

      if (existing) {
         res.status(409).json({
            success: false,
            message: "A certificate with this slug already exists.",
         });
         return;
      }

      const certificate = await Certificate.create({
         ...data,
         skills: data.skills ?? [],
         isVerified: data.isVerified ?? false,
         isFeatured: data.isFeatured ?? false,
         status: data.status ?? "draft",
         displayOrder: data.displayOrder ?? 0,
      });

      res.status(201).json({
         success: true,
         message: "Certificate created successfully.",
         data: { certificate },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create certificate error");

      res.status(500).json({
         success: false,
         message: "Unable to create certificate.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL CERTIFICATES
// ==========================================

export async function getAllCertificates(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};

      const allowedStatuses = ["draft", "published", "archived"];

      if (typeof req.query.status === "string") {
         if (!allowedStatuses.includes(req.query.status)) {
            res.status(400).json({
               success: false,
               message: "Invalid certificate status.",
            });
            return;
         }

         filter.status = req.query.status;
      }

      if (typeof req.query.category === "string") {
         filter.category = req.query.category;
      }

      const [certificates, total] = await Promise.all([
         Certificate.find(filter)
            .sort({ displayOrder: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Certificate.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            certificates,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get certificates error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve certificates.",
      });
   }
}

// ==========================================
// PUBLIC: GET PUBLISHED CERTIFICATES
// ==========================================

export async function getPublicCertificates(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {
         status: "published",
      };

      if (typeof req.query.category === "string") {
         filter.category = req.query.category;
      }

      const [certificates, total] = await Promise.all([
         Certificate.find(filter)
            .select("-__v")
            .sort({ isFeatured: -1, displayOrder: 1, issueDate: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Certificate.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            certificates,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      res.status(500).json({
         success: false,
         message: "Unable to retrieve certificates.",
      });
   }
}

// ==========================================
// PUBLIC: GET CERTIFICATE BY SLUG
// ==========================================

export async function getPublicCertificateBySlug(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const slug = String(req.params.slug ?? "").trim().toLowerCase();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate slug.",
         });
         return;
      }

      const certificate = await Certificate.findOne({
         slug,
         status: "published",
      }).select("-__v");

      if (!certificate) {
         res.status(404).json({
            success: false,
            message: "Certificate not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { certificate },
      });
   } catch (error) {
      res.status(500).json({
         success: false,
         message: "Unable to retrieve certificate.",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE CERTIFICATE
// ==========================================

export async function getCertificateById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const certificateId = getCertificateId(req);

      if (!isValidObjectId(certificateId)) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate ID.",
         });
         return;
      }

      const certificate = await Certificate.findById(certificateId);

      if (!certificate) {
         res.status(404).json({
            success: false,
            message: "Certificate not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { certificate },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get certificate details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve certificate.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE CERTIFICATE
// ==========================================

export async function updateCertificate(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const certificateId = getCertificateId(req);

      if (!isValidObjectId(certificateId)) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate ID.",
         });
         return;
      }

      const parsed = updateCertificateSchema.safeParse(req.body);

      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
         res.status(400).json({
            success: false,
            message: "Provide valid certificate fields to update.",
            errors: parsed.success
               ? undefined
               : parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      const current = await Certificate.findById(certificateId);

      if (!current) {
         res.status(404).json({
            success: false,
            message: "Certificate not found.",
         });
         return;
      }

      if (data.slug) {
         const existing = await Certificate.findOne({
            slug: data.slug,
            _id: { $ne: certificateId },
         }).select("_id");

         if (existing) {
            res.status(409).json({
               success: false,
               message: "Another certificate already uses this slug.",
            });
            return;
         }
      }

      const issueDate = data.issueDate ?? current.issueDate;
      const expiryDate = data.expiryDate !== undefined
         ? data.expiryDate
         : current.expiryDate;

      if (expiryDate && expiryDate <= issueDate) {
         res.status(400).json({
            success: false,
            message: "Expiry date must be after issue date.",
         });
         return;
      }

      Object.assign(current, data);
      await current.save();

      res.status(200).json({
         success: true,
         message: "Certificate updated successfully.",
         data: { certificate: current },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update certificate error");

      res.status(500).json({
         success: false,
         message: "Unable to update certificate.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE CERTIFICATE STATUS
// ==========================================

export async function updateCertificateStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const certificateId = getCertificateId(req);

      if (!isValidObjectId(certificateId)) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate ID.",
         });
         return;
      }

      const parsed = certificateStatusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate status.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const certificate = await Certificate.findByIdAndUpdate(
         certificateId,
         { $set: { status: parsed.data.status } },
         { new: true, runValidators: true }
      );

      if (!certificate) {
         res.status(404).json({
            success: false,
            message: "Certificate not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Certificate status updated successfully.",
         data: { certificate },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update certificate status error");

      res.status(500).json({
         success: false,
         message: "Unable to update certificate status.",
      });
   }
}

// ==========================================
// ADMIN: DELETE CERTIFICATE
// ==========================================

export async function deleteCertificate(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const certificateId = getCertificateId(req);

      if (!isValidObjectId(certificateId)) {
         res.status(400).json({
            success: false,
            message: "Invalid certificate ID.",
         });
         return;
      }

      const certificate = await Certificate.findById(certificateId);

      if (!certificate) {
         res.status(404).json({
            success: false,
            message: "Certificate not found.",
         });
         return;
      }

      await certificate.deleteOne();

      res.status(200).json({
         success: true,
         message: "Certificate deleted successfully.",
      });
   } catch (error) {
      req.log?.error({ err: error }, "Delete certificate error");

      res.status(500).json({
         success: false,
         message: "Unable to delete certificate.",
      });
   }
}
