
import type { Request, Response } from "express";
import { isValidObjectId, Types } from "mongoose";
import { z } from "zod";

import Testimonial from "../models/Testimonial.js";

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const createTestimonialSchema = z.object({
   clientName: z.string().trim().min(2).max(150),
   clientRole: z.string().trim().max(150).optional(),
   companyName: z.string().trim().max(150).optional(),
   clientImage: z.string().trim().max(2000).optional(),

   rating: z.number().int().min(1).max(5),
   review: z.string().trim().min(5).max(3000),

   project: z.string().optional().nullable(),
   projectName: z.string().trim().max(150).optional(),
   companyLogo: z.string().trim().max(2000).optional(),

   isVerified: z.boolean().optional(),
   isFeatured: z.boolean().optional(),

   status: z.enum(["draft", "published", "archived"]).optional(),
   displayOrder: z.number().int().min(0).optional(),

   testimonialDate: z.string().datetime().optional().nullable(),
});

const updateTestimonialSchema = createTestimonialSchema
   .partial()
   .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
   });

// ==========================================
// HELPERS
// ==========================================

function getTestimonialId(req: Request): string | null {
   const id = req.params.testimonialId;

   if (typeof id !== "string" || !isValidObjectId(id)) {
      return null;
   }

   return id;
}

function parseTestimonialDate(
   value: string | null | undefined
): Date | null | undefined {
   if (value === undefined) return undefined;
   if (value === null) return null;

   return new Date(value);
}

// ==========================================
// PUBLIC: GET PUBLISHED TESTIMONIALS
// ==========================================

export async function getPublishedTestimonials(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const featuredOnly = req.query.featured === "true";

      const filter: Record<string, unknown> = {
         status: "published",
      };

      if (featuredOnly) {
         filter.isFeatured = true;
      }

      const testimonials = await Testimonial.find(filter)
         .select("-__v")
         .sort({ displayOrder: 1, createdAt: -1 })
         .lean();

      res.status(200).json({
         success: true,
         count: testimonials.length,
         data: testimonials,
      });
   } catch (error) {
      console.error("Get published testimonials error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch testimonials",
      });
   }
}

// ==========================================
// ADMIN: GET ALL TESTIMONIALS
// ==========================================

export async function getAllTestimonials(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(
         100,
         Math.max(1, Number(req.query.limit) || 20)
      );

      const skip = (page - 1) * limit;
      const status = req.query.status;

      const filter: Record<string, unknown> = {};

      if (
         status === "draft" ||
         status === "published" ||
         status === "archived"
      ) {
         filter.status = status;
      }

      if (req.query.featured === "true") {
         filter.isFeatured = true;
      }

      if (req.query.featured === "false") {
         filter.isFeatured = false;
      }

      const [testimonials, total] = await Promise.all([
         Testimonial.find(filter)
            .select("-__v")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Testimonial.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: testimonials,
         pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
         },
      });
   } catch (error) {
      console.error("Get all testimonials error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch testimonials",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE TESTIMONIAL
// ==========================================

export async function getTestimonialById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const testimonialId = getTestimonialId(req);

      if (!testimonialId) {
         res.status(400).json({
            success: false,
            message: "Invalid testimonial ID",
         });
         return;
      }

      const testimonial = await Testimonial.findById(testimonialId)
         .select("-__v")
         .lean();

      if (!testimonial) {
         res.status(404).json({
            success: false,
            message: "Testimonial not found",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: testimonial,
      });
   } catch (error) {
      console.error("Get testimonial error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch testimonial",
      });
   }
}

// ==========================================
// ADMIN: CREATE TESTIMONIAL
// ==========================================

export async function createTestimonial(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const validation = createTestimonialSchema.safeParse(req.body);

      if (!validation.success) {
         res.status(400).json({
            success: false,
            message: "Invalid testimonial data",
            errors: validation.error.flatten(),
         });
         return;
      }

      const data = validation.data;

      if (data.project && !isValidObjectId(data.project)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID",
         });
         return;
      }

      const testimonial = await Testimonial.create({
         ...data,
         project: data.project
            ? new Types.ObjectId(data.project)
            : null,
         testimonialDate: parseTestimonialDate(data.testimonialDate),
      });

      res.status(201).json({
         success: true,
         message: "Testimonial created successfully",
         data: testimonial,
      });
   } catch (error) {
      console.error("Create testimonial error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to create testimonial",
      });
   }
}

// ==========================================
// ADMIN: UPDATE TESTIMONIAL
// ==========================================

export async function updateTestimonial(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const testimonialId = getTestimonialId(req);

      if (!testimonialId) {
         res.status(400).json({
            success: false,
            message: "Invalid testimonial ID",
         });
         return;
      }

      const validation = updateTestimonialSchema.safeParse(req.body);

      if (!validation.success) {
         res.status(400).json({
            success: false,
            message: "Invalid testimonial data",
            errors: validation.error.flatten(),
         });
         return;
      }

      const data = validation.data;

      if (data.project && !isValidObjectId(data.project)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID",
         });
         return;
      }

      const testimonial = await Testimonial.findById(testimonialId);

      if (!testimonial) {
         res.status(404).json({
            success: false,
            message: "Testimonial not found",
         });
         return;
      }

      // Update normal fields
      if (data.clientName !== undefined) {
         testimonial.clientName = data.clientName;
      }

      if (data.clientRole !== undefined) {
         testimonial.clientRole = data.clientRole;
      }

      if (data.companyName !== undefined) {
         testimonial.companyName = data.companyName;
      }

      if (data.clientImage !== undefined) {
         testimonial.clientImage = data.clientImage;
      }

      if (data.rating !== undefined) {
         testimonial.rating = data.rating;
      }

      if (data.review !== undefined) {
         testimonial.review = data.review;
      }

      if (data.projectName !== undefined) {
         testimonial.projectName = data.projectName;
      }

      if (data.companyLogo !== undefined) {
         testimonial.companyLogo = data.companyLogo;
      }

      if (data.isVerified !== undefined) {
         testimonial.isVerified = data.isVerified;
      }

      if (data.isFeatured !== undefined) {
         testimonial.isFeatured = data.isFeatured;
      }

      if (data.status !== undefined) {
         testimonial.status = data.status;
      }

      if (data.displayOrder !== undefined) {
         testimonial.displayOrder = data.displayOrder;
      }

      // Update project reference
      if (data.project !== undefined) {
         testimonial.set(
            "project",
            data.project ? new Types.ObjectId(data.project) : null
         );
      }

      // Update testimonial date
      if (data.testimonialDate !== undefined) {
         testimonial.set(
            "testimonialDate",
            parseTestimonialDate(data.testimonialDate)
         );
      }

      await testimonial.save();

      res.status(200).json({
         success: true,
         message: "Testimonial updated successfully",
         data: testimonial,
      });
   } catch (error) {
      console.error("Update testimonial error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to update testimonial",
      });
   }
}

// ==========================================
// ADMIN: DELETE TESTIMONIAL
// ==========================================

export async function deleteTestimonial(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const testimonialId = getTestimonialId(req);

      if (!testimonialId) {
         res.status(400).json({
            success: false,
            message: "Invalid testimonial ID",
         });
         return;
      }

      const testimonial = await Testimonial.findById(testimonialId);

      if (!testimonial) {
         res.status(404).json({
            success: false,
            message: "Testimonial not found",
         });
         return;
      }

      await testimonial.deleteOne();

      res.status(200).json({
         success: true,
         message: "Testimonial deleted successfully",
      });
   } catch (error) {
      console.error("Delete testimonial error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to delete testimonial",
      });
   }
}

