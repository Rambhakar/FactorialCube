
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import Invoice from "../models/Invoice.js";
import User from "../models/User.js";
import Project from "../models/Project.js";

import {
   calculateInvoice,
   generateInvoiceNumber,
   roundMoney,
} from "../services/invoiceService.js";

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const itemSchema = z.object({
   description: z.string().trim().min(2).max(500),
   quantity: z.number().positive().max(100000),
   unitPrice: z.number().min(0).max(100000000),
   taxRate: z.number().min(0).max(100).default(0),
});

const createInvoiceSchema = z.object({
   clientId: z.string().refine(isValidObjectId, "Invalid client ID"),
   projectId: z.string().refine(isValidObjectId, "Invalid project ID").optional(),
   items: z.array(itemSchema).min(1).max(100),
   discount: z.number().min(0).default(0),
   currency: z.string().length(3).default("INR"),
   gstEnabled: z.boolean().default(false),
   gstin: z.string().trim().length(15).optional(),
   placeOfSupply: z.string().trim().max(100).optional(),
   issueDate: z.coerce.date().optional(),
   dueDate: z.coerce.date(),
   notes: z.string().trim().max(2000).optional(),
   terms: z.string().trim().max(3000).optional(),
});

const updateInvoiceSchema = z.object({
   items: z.array(itemSchema).min(1).max(100).optional(),
   discount: z.number().min(0).optional(),
   dueDate: z.coerce.date().optional(),
   notes: z.string().trim().max(2000).optional(),
   terms: z.string().trim().max(3000).optional(),
   gstEnabled: z.boolean().optional(),
   gstin: z.string().trim().length(15).nullable().optional(),
   placeOfSupply: z.string().trim().max(100).nullable().optional(),
});

const invoiceStatusSchema = z.object({
   status: z.enum(["sent", "cancelled"]),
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

function getInvoiceId(req: Request): string {
   return String(req.params.invoiceId ?? "");
}

// ==========================================
// CREATE INVOICE
// POST /api/v1/admin/invoices
// ==========================================

export async function createInvoice(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = createInvoiceSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid invoice details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      const issueDate = data.issueDate ?? new Date();

      if (data.dueDate < issueDate) {
         res.status(400).json({
            success: false,
            message: "Due date cannot be before issue date.",
         });
         return;
      }

      if (data.gstEnabled && !data.gstin) {
         res.status(400).json({
            success: false,
            message: "GSTIN is required when GST is enabled.",
         });
         return;
      }

      if (data.gstin && !/^[0-9A-Z]{15}$/.test(data.gstin)) {
         res.status(400).json({
            success: false,
            message: "Invalid GSTIN format.",
         });
         return;
      }

      const client = await User.findOne({
         _id: data.clientId,
         role: "client",
         status: "active",
      }).select("_id");

      if (!client) {
         res.status(404).json({
            success: false,
            message: "Active client not found.",
         });
         return;
      }

      if (data.projectId) {
         const project = await Project.findOne({
            _id: data.projectId,
            client: client._id,
         }).select("_id");

         if (!project) {
            res.status(404).json({
               success: false,
               message: "Project not found for this client.",
            });
            return;
         }
      }

      let totals;

      try {
         totals = calculateInvoice(data.items, data.discount);
      } catch (error) {
         res.status(400).json({
            success: false,
            message: error instanceof Error ? error.message : "Invalid invoice total.",
         });
         return;
      }

      const invoice = await Invoice.create({
         invoiceNumber: generateInvoiceNumber(),
         client: client._id,
         project: data.projectId ?? null,
         createdBy: req.user!.id,
         ...totals,
         currency: data.currency.toUpperCase(),
         status: "draft",
         gstEnabled: data.gstEnabled,
         gstin: data.gstin,
         placeOfSupply: data.placeOfSupply,
         issueDate,
         dueDate: data.dueDate,
         notes: data.notes,
         terms: data.terms,
         amountPaid: 0,
      });

      res.status(201).json({
         success: true,
         message: "Invoice created successfully.",
         data: { invoice },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create invoice error");

      res.status(500).json({
         success: false,
         message: "Unable to create invoice.",
      });
   }
}

// ==========================================
// GET ALL INVOICES
// GET /api/v1/admin/invoices
// ==========================================

export async function getAllInvoices(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};

      if (typeof req.query.status === "string") {
         const allowedStatuses = [
            "draft",
            "sent",
            "partially_paid",
            "paid",
            "overdue",
            "cancelled",
         ];

         if (!allowedStatuses.includes(req.query.status)) {
            res.status(400).json({
               success: false,
               message: "Invalid invoice status.",
            });
            return;
         }

         filter.status = req.query.status;
      }

      if (typeof req.query.clientId === "string") {
         if (!isValidObjectId(req.query.clientId)) {
            res.status(400).json({
               success: false,
               message: "Invalid client ID.",
            });
            return;
         }

         filter.client = req.query.clientId;
      }

      const [invoices, total] = await Promise.all([
         Invoice.find(filter)
            .populate("client", "firstName lastName email companyName")
            .populate("project", "name status")
            .populate("createdBy", "firstName lastName email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Invoice.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            invoices,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get invoices error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve invoices.",
      });
   }
}

// ==========================================
// GET SINGLE INVOICE
// GET /api/v1/admin/invoices/:invoiceId
// ==========================================

export async function getInvoiceById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const invoiceId = getInvoiceId(req);

      if (!isValidObjectId(invoiceId)) {
         res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
         });
         return;
      }

      const invoice = await Invoice.findById(invoiceId)
         .populate("client", "firstName lastName email companyName")
         .populate("project", "name status")
         .populate("createdBy", "firstName lastName email");

      if (!invoice) {
         res.status(404).json({
            success: false,
            message: "Invoice not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { invoice },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get invoice error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve invoice.",
      });
   }
}

// ==========================================
// UPDATE INVOICE
// PATCH /api/v1/admin/invoices/:invoiceId
// ==========================================

export async function updateInvoice(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const invoiceId = getInvoiceId(req);

      if (!isValidObjectId(invoiceId)) {
         res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
         });
         return;
      }

      const parsed = updateInvoiceSchema.safeParse(req.body);

      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
         res.status(400).json({
            success: false,
            message: "Provide valid invoice fields to update.",
            errors: parsed.success ? undefined : parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const invoice = await Invoice.findById(invoiceId);

      if (!invoice) {
         res.status(404).json({
            success: false,
            message: "Invoice not found.",
         });
         return;
      }

      if (invoice.status === "paid" || invoice.status === "cancelled") {
         res.status(409).json({
            success: false,
            message: "Paid or cancelled invoices cannot be edited.",
         });
         return;
      }

      const updates = parsed.data;

      if (updates.dueDate && updates.dueDate < invoice.issueDate) {
         res.status(400).json({
            success: false,
            message: "Due date cannot be before issue date.",
         });
         return;
      }

      const nextItems = updates.items ?? invoice.items.map((item) => ({
         description: item.description,
         quantity: item.quantity,
         unitPrice: item.unitPrice,
         taxRate: item.taxRate,
      }));

      const nextDiscount = updates.discount ?? invoice.discount;

      if (updates.items || updates.discount !== undefined) {
         const totals = calculateInvoice(nextItems, nextDiscount);

         invoice.items = totals.items;
         invoice.subtotal = totals.subtotal;
         invoice.taxAmount = totals.taxAmount;
         invoice.discount = totals.discount;
         invoice.total = totals.total;
         invoice.balanceDue = roundMoney(totals.total - invoice.amountPaid);

         if (invoice.balanceDue < 0) {
            res.status(400).json({
               success: false,
               message: "Updated total cannot be less than the amount already paid.",
            });
            return;
         }

         if (invoice.amountPaid > 0 && invoice.balanceDue > 0) {
            invoice.status = "partially_paid";
         }
      }

      if (updates.dueDate !== undefined) invoice.dueDate = updates.dueDate;
      if (updates.notes !== undefined) invoice.notes = updates.notes;
      if (updates.terms !== undefined) invoice.terms = updates.terms;
      if (updates.gstEnabled !== undefined) invoice.gstEnabled = updates.gstEnabled;
      if (updates.gstin !== undefined) invoice.gstin = updates.gstin ?? undefined;
      if (updates.placeOfSupply !== undefined) {
         invoice.placeOfSupply = updates.placeOfSupply ?? undefined;
      }

      await invoice.save();

      res.status(200).json({
         success: true,
         message: "Invoice updated successfully.",
         data: { invoice },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update invoice error");

      res.status(500).json({
         success: false,
         message: "Unable to update invoice.",
      });
   }
}

// ==========================================
// CHANGE INVOICE STATUS
// PATCH /api/v1/admin/invoices/:invoiceId/status
// ==========================================

export async function updateInvoiceStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const invoiceId = getInvoiceId(req);

      if (!isValidObjectId(invoiceId)) {
         res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
         });
         return;
      }

      const parsed = invoiceStatusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Only sent or cancelled status can be set here.",
         });
         return;
      }

      const invoice = await Invoice.findById(invoiceId);

      if (!invoice) {
         res.status(404).json({
            success: false,
            message: "Invoice not found.",
         });
         return;
      }

      if (invoice.status === "paid") {
         res.status(409).json({
            success: false,
            message: "A paid invoice cannot be changed.",
         });
         return;
      }

      if (parsed.data.status === "cancelled" && invoice.amountPaid > 0) {
         res.status(409).json({
            success: false,
            message: "An invoice with received payments cannot be cancelled.",
         });
         return;
      }

      invoice.status = parsed.data.status;
      await invoice.save();

      res.status(200).json({
         success: true,
         message: "Invoice status updated successfully.",
         data: { invoice },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Invoice status update error");

      res.status(500).json({
         success: false,
         message: "Unable to update invoice status.",
      });
   }
}

// ==========================================
// GET MY INVOICES
// GET /api/v1/client/invoices
// ==========================================

export async function getMyInvoices(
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

      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter = { client: clientId };

      const [invoices, total] = await Promise.all([
         Invoice.find(filter)
            .select("-__v")
            .populate("project", "name status")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Invoice.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            invoices,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client invoices error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve your invoices.",
      });
   }
}

// ==========================================
// GET MY SINGLE INVOICE
// GET /api/v1/client/invoices/:invoiceId
// ==========================================

export async function getMyInvoiceById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;
      const invoiceId = getInvoiceId(req);

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      if (!isValidObjectId(invoiceId)) {
         res.status(400).json({
            success: false,
            message: "Invalid invoice ID.",
         });
         return;
      }

      const invoice = await Invoice.findOne({
         _id: invoiceId,
         client: clientId,
      })
         .select("-__v")
         .populate("project", "name status");

      if (!invoice) {
         res.status(404).json({
            success: false,
            message: "Invoice not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { invoice },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client invoice error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve invoice.",
      });
   }
}
