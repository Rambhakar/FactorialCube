import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import Portfolio from "../models/Portfolio.js";

// ==========================================
// VALIDATION HELPERS
// ==========================================

// Convert blank optional form values into undefined.
// This prevents Zod from rejecting "" for optional fields.
const emptyToUndefined = (value: unknown): unknown => {
   if (value === "" || value === null) return undefined;
   return value;
};

const optionalText = (maxLength: number) =>
   z.preprocess(
      emptyToUndefined,
      z.string().trim().max(maxLength).optional()
   );

const optionalUrl = (maxLength = 2000) =>
   z.preprocess(
      emptyToUndefined,
      z.string().trim().url().max(maxLength).optional()
   );

const optionalDate = z.preprocess(
   emptyToUndefined,
   z.coerce.date().optional()
);

// Accept normal HTTPS image URLs OR compressed image data URLs from the upload form.
// The frontend limits each compressed image to 500 KB.
const imageValueSchema = z.string().trim().max(500_000).refine(
   (value) =>
      /^https?:\/\//i.test(value) ||
      /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value),
   "Image must be a valid HTTP(S) URL or an uploaded image."
);

const optionalStringArray = (maxItems: number, maxLength: number) =>
   z.preprocess(
      (value) => {
         if (value === "" || value === null) return undefined;
         return value;
      },
      z
         .array(z.string().trim().min(1).max(maxLength))
         .max(maxItems)
         .optional()
   );

// ==========================================
// VALIDATION
// ==========================================

const portfolioSchema = z.object({
   title: z.string().trim().min(2).max(150),

   slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2)
      .max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),

   shortDescription: z.string().trim().min(2).max(300),

   description: z.string().trim().min(2).max(10000),

   category: z.string().trim().min(2).max(100),

   clientName: optionalText(150),

   thumbnail: imageValueSchema,

   images: z.preprocess(
      (value) => {
         if (value === "" || value === null) return undefined;
         if (Array.isArray(value)) {
            return value
               .filter((item) => typeof item === "string" && item.trim() !== "")
               .map((item) => item.trim());
         }
         return value;
      },
      z.array(imageValueSchema).max(20).optional()
   ),

   technologies: optionalStringArray(30, 100),

   liveUrl: optionalUrl(),

   repositoryUrl: optionalUrl(),

   projectDate: optionalDate,

   completionDate: optionalDate,

   status: z.enum(["draft", "published", "archived"]).optional(),

   isFeatured: z.boolean().optional(),

   displayOrder: z.number().int().min(0).optional(),

   seoTitle: optionalText(70),

   seoDescription: optionalText(200),
});

const updatePortfolioSchema = portfolioSchema.partial();

const statusSchema = z.object({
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

function getPortfolioId(req: Request): string {
   return String(req.params.portfolioId ?? "");
}

function sendValidationError(
   res: Response,
   message: string,
   error: z.ZodError
): void {
   res.status(400).json({
      success: false,
      message,
      errors: error.flatten().fieldErrors,
   });
}

function sendDuplicateKeyError(
   res: Response,
   error: unknown
): boolean {
   if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
   ) {
      res.status(409).json({
         success: false,
         message: "A portfolio project with this slug already exists.",
      });
      return true;
   }

   return false;
}

// ==========================================
// ADMIN: CREATE PORTFOLIO
// POST /api/v1/admin/portfolio
// ==========================================

export async function createPortfolio(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = portfolioSchema.safeParse(req.body);

      if (!parsed.success) {
         sendValidationError(res, "Invalid portfolio details.", parsed.error);
         return;
      }

      const data = parsed.data;

      const existing = await Portfolio.findOne({
         slug: data.slug,
      }).select("_id");

      if (existing) {
         res.status(409).json({
            success: false,
            message: "A portfolio project with this slug already exists.",
         });
         return;
      }

      const portfolio = await Portfolio.create({
         ...data,
         images: data.images ?? [],
         technologies: data.technologies ?? [],
         status: data.status ?? "draft",
         isFeatured: data.isFeatured ?? false,
         displayOrder: data.displayOrder ?? 0,
      });

      res.status(201).json({
         success: true,
         message: "Portfolio project created successfully.",
         data: { portfolio },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create portfolio error");

      if (sendDuplicateKeyError(res, error)) {
         return;
      }

      res.status(500).json({
         success: false,
         message: "Unable to create portfolio project.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL PORTFOLIO PROJECTS
// GET /api/v1/admin/portfolio
// ==========================================

export async function getAllPortfolio(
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
               message: "Invalid portfolio status.",
            });
            return;
         }

         filter.status = req.query.status;
      }

      if (typeof req.query.category === "string" && req.query.category.trim()) {
         filter.category = req.query.category.trim();
      }

      const [projects, total] = await Promise.all([
         Portfolio.find(filter)
            .select("-__v")
            .sort({ displayOrder: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Portfolio.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            projects,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get portfolio error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve portfolio projects.",
      });
   }
}

// ==========================================
// PUBLIC: GET PUBLISHED PORTFOLIO
// GET /api/v1/portfolio
// ==========================================

export async function getPublicPortfolio(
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

      if (typeof req.query.category === "string" && req.query.category.trim()) {
         filter.category = req.query.category.trim();
      }

      const [projects, total] = await Promise.all([
         Portfolio.find(filter)
            .select("-__v")
            .sort({ isFeatured: -1, displayOrder: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Portfolio.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            projects,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get public portfolio error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve portfolio.",
      });
   }
}

// ==========================================
// PUBLIC: GET PROJECT BY SLUG
// GET /api/v1/portfolio/slug/:slug
// ==========================================

export async function getPublicPortfolioBySlug(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const slug = String(req.params.slug ?? "").trim().toLowerCase();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
         res.status(400).json({
            success: false,
            message: "Invalid project slug.",
         });
         return;
      }

      const project = await Portfolio.findOne({
         slug,
         status: "published",
      }).select("-__v");

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Portfolio project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get public portfolio by slug error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve portfolio project.",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE PROJECT
// GET /api/v1/admin/portfolio/:portfolioId
// ==========================================

export async function getPortfolioById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const portfolioId = getPortfolioId(req);

      if (!isValidObjectId(portfolioId)) {
         res.status(400).json({
            success: false,
            message: "Invalid portfolio ID.",
         });
         return;
      }

      const project = await Portfolio.findById(portfolioId).select("-__v");

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Portfolio project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get portfolio details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve portfolio project.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE PROJECT
// PATCH /api/v1/admin/portfolio/:portfolioId
// ==========================================

export async function updatePortfolio(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const portfolioId = getPortfolioId(req);

      if (!isValidObjectId(portfolioId)) {
         res.status(400).json({
            success: false,
            message: "Invalid portfolio ID.",
         });
         return;
      }

      const parsed = updatePortfolioSchema.safeParse(req.body);

      if (!parsed.success) {
         sendValidationError(res, "Provide valid fields to update.", parsed.error);
         return;
      }

      const data = parsed.data;

      if (Object.keys(data).length === 0) {
         res.status(400).json({
            success: false,
            message: "Provide at least one field to update.",
         });
         return;
      }

      if (data.slug) {
         const existing = await Portfolio.findOne({
            slug: data.slug,
            _id: { $ne: portfolioId },
         }).select("_id");

         if (existing) {
            res.status(409).json({
               success: false,
               message: "Another project already uses this slug.",
            });
            return;
         }
      }

      const project = await Portfolio.findByIdAndUpdate(
         portfolioId,
         { $set: data },
         { new: true, runValidators: true }
      ).select("-__v");

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Portfolio project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Portfolio project updated successfully.",
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update portfolio error");

      if (sendDuplicateKeyError(res, error)) {
         return;
      }

      res.status(500).json({
         success: false,
         message: "Unable to update portfolio project.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE PROJECT STATUS
// PATCH /api/v1/admin/portfolio/:portfolioId/status
// ==========================================

export async function updatePortfolioStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const portfolioId = getPortfolioId(req);

      if (!isValidObjectId(portfolioId)) {
         res.status(400).json({
            success: false,
            message: "Invalid portfolio ID.",
         });
         return;
      }

      const parsed = statusSchema.safeParse(req.body);

      if (!parsed.success) {
         sendValidationError(res, "Invalid portfolio status.", parsed.error);
         return;
      }

      const project = await Portfolio.findByIdAndUpdate(
         portfolioId,
         { $set: { status: parsed.data.status } },
         { new: true, runValidators: true }
      ).select("-__v");

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Portfolio project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Portfolio status updated successfully.",
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update portfolio status error");

      res.status(500).json({
         success: false,
         message: "Unable to update portfolio status.",
      });
   }
}

// ==========================================
// ADMIN: DELETE PROJECT
// DELETE /api/v1/admin/portfolio/:portfolioId
// ==========================================

export async function deletePortfolio(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const portfolioId = getPortfolioId(req);

      if (!isValidObjectId(portfolioId)) {
         res.status(400).json({
            success: false,
            message: "Invalid portfolio ID.",
         });
         return;
      }

      const project = await Portfolio.findById(portfolioId);

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Portfolio project not found.",
         });
         return;
      }

      await project.deleteOne();

      res.status(200).json({
         success: true,
         message: "Portfolio project deleted successfully.",
      });
   } catch (error) {
      req.log?.error({ err: error }, "Delete portfolio error");

      res.status(500).json({
         success: false,
         message: "Unable to delete portfolio project.",
      });
   }
}


