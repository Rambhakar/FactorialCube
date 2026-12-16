
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import ContactEnquiry from "../models/ContactEnquiry.js";
import { isDatabaseConnected } from "../config/database.js";

// ==========================================
// CONSTANTS
// ==========================================

const CONTACT_STATUSES = [
   "new",
   "contacted",
   "in_progress",
   "converted",
   "closed",
] as const;

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const contactSchema = z.object({
   name: z.string().trim().min(2).max(100),

   email: z.string().trim().email().max(254),

   phone: z
      .string()
      .trim()
      .min(7, "Phone number must contain at least 7 characters.")
      .max(20, "Phone number must not exceed 20 characters.")
      .regex(
         /^\+?[0-9\s().-]{7,20}$/,
         "Please enter a valid phone number."
      ),

   service: z.string().trim().min(2).max(100),

   projectDetails: z.string().trim().min(10).max(5000),
});

const statusSchema = z.object({
   status: z.enum(CONTACT_STATUSES),
});

const listQuerySchema = z.object({
   page: z.coerce.number().int().positive().max(100000).default(1),

   limit: z.coerce.number().int().positive().max(100).default(20),

   status: z.enum(CONTACT_STATUSES).optional(),

   search: z.string().trim().max(100).optional(),
});

// ==========================================
// HELPERS
// ==========================================

function databaseUnavailable(res: Response): void {
   res.status(503).json({
      success: false,
      message: "Database is currently unavailable.",
   });
}

function escapeRegex(value: string): string {
   return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getContactId(req: Request): string {
   return String(req.params.contactId ?? "");
}

// ==========================================
// PUBLIC: SUBMIT CONTACT ENQUIRY
// POST /api/v1/contact
// ==========================================

export async function submitContactEnquiry(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const parsed = contactSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please enter valid contact details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      const enquiry = await ContactEnquiry.create({
         name: data.name,
         email: data.email.toLowerCase(),
         phone: data.phone.trim(),
         service: data.service,
         projectDetails: data.projectDetails,
         status: "new",
         ipAddress: req.ip?.slice(0, 64),
         userAgent: req.get("user-agent")?.slice(0, 512),
      });

      res.status(201).json({
         success: true,
         message: "Your enquiry has been submitted successfully.",
         data: {
            enquiry: {
               id: enquiry._id,
               name: enquiry.name,
               email: enquiry.email,
               phone: enquiry.phone,
               service: enquiry.service,
               projectDetails: enquiry.projectDetails,
               status: enquiry.status,
               createdAt: enquiry.createdAt,
            },
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Submit contact enquiry error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to submit your enquiry.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL CONTACT ENQUIRIES
// GET /api/v1/contact/admin
// ==========================================

export async function getAllContactEnquiries(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const parsed = listQuerySchema.safeParse(req.query);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid enquiry filters.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const { page, limit, status, search } = parsed.data;

      const filter: Record<string, any> = {};

      if (status) {
         filter.status = status;
      }

      // Search by name, email, phone, service or project details.
      if (search) {
         const regex = new RegExp(escapeRegex(search), "i");

         filter.$or = [
            { name: regex },
            { email: regex },
            { phone: regex },
            { service: regex },
            { projectDetails: regex },
         ];
      }

      const skip = (page - 1) * limit;

      const [enquiries, total] = await Promise.all([
         ContactEnquiry.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         ContactEnquiry.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            enquiries,
            pagination: {
               total,
               page,
               limit,
               pages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Get contact enquiries error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to retrieve contact enquiries.",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE CONTACT ENQUIRY
// GET /api/v1/contact/admin/:contactId
// ==========================================

export async function getContactEnquiryById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const contactId = getContactId(req);

      if (!isValidObjectId(contactId)) {
         res.status(400).json({
            success: false,
            message: "Invalid enquiry ID.",
         });
         return;
      }

      const enquiry = await ContactEnquiry.findById(contactId).lean();

      if (!enquiry) {
         res.status(404).json({
            success: false,
            message: "Contact enquiry not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { enquiry },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Get contact enquiry error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to retrieve enquiry.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE CONTACT ENQUIRY STATUS
// PATCH /api/v1/contact/admin/:contactId/status
// ==========================================

export async function updateContactEnquiryStatus(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const contactId = getContactId(req);

      if (!isValidObjectId(contactId)) {
         res.status(400).json({
            success: false,
            message: "Invalid enquiry ID.",
         });
         return;
      }

      const parsed = statusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid enquiry status.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const enquiry = await ContactEnquiry.findByIdAndUpdate(
         contactId,
         {
            $set: {
               status: parsed.data.status,
            },
         },
         {
            new: true,
            runValidators: true,
         }
      );

      if (!enquiry) {
         res.status(404).json({
            success: false,
            message: "Contact enquiry not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Enquiry status updated successfully.",
         data: { enquiry },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Update contact enquiry status error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to update enquiry status.",
      });
   }
}

// ==========================================
// ADMIN: DELETE CONTACT ENQUIRY
// DELETE /api/v1/contact/admin/:contactId
// ==========================================

export async function deleteContactEnquiry(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const contactId = getContactId(req);

      if (!isValidObjectId(contactId)) {
         res.status(400).json({
            success: false,
            message: "Invalid enquiry ID.",
         });
         return;
      }

      const deletedEnquiry =
         await ContactEnquiry.findByIdAndDelete(contactId);

      if (!deletedEnquiry) {
         res.status(404).json({
            success: false,
            message: "Contact enquiry not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Contact enquiry deleted successfully.",
         data: {
            id: deletedEnquiry._id,
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Delete contact enquiry error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to delete contact enquiry.",
      });
   }
}
