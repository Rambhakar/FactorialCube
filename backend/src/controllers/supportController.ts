
import type { Request, Response } from "express";
import { isValidObjectId, Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import Support from "../models/Support.js";
import User from "../models/User.js";

// ==========================================
// VALIDATION
// ==========================================

const categoryMap: Record<string, string> = {
   "General Enquiry": "general",
   "Technical Support": "technical",
   "Billing": "billing",
   "Billing & Payments": "billing",
   "Project Support": "project",
   "Project Assistance": "project",
   "Website Support": "website",
   "Other": "other",
};

const createTicketSchema = z.object({
   subject: z.string().trim().min(3).max(200),

   description: z.string().trim().min(10).max(5000),

   category: z.preprocess(
      (value) => {
         if (typeof value !== "string") return value;

         return (
            categoryMap[value] ??
            value.trim().toLowerCase()
         );
      },
      z.enum([
         "general",
         "technical",
         "billing",
         "project",
         "website",
         "other",
      ])
   ).optional(),

   priority: z.preprocess(
      (value) =>
         typeof value === "string"
            ? value.trim().toLowerCase()
            : value,
      z.enum(["low", "medium", "high", "urgent"])
   ).optional(),
});

const replySchema = z.object({
   message: z.string().trim().min(1).max(5000),
   attachments: z.array(z.string().url()).max(5).optional(),
});

const statusSchema = z.object({
   status: z.enum([
      "open",
      "in_progress",
      "waiting_for_client",
      "resolved",
      "closed",
   ]),
});

const prioritySchema = z.object({
   priority: z.enum(["low", "medium", "high", "urgent"]),
});

const assignSchema = z.object({
   adminId: z.string().refine(isValidObjectId, "Invalid admin ID"),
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

function getTicketId(req: Request): string {
   return String(req.params.ticketId ?? "");
}

function getClientId(req: Request): string | null {
   const id = req.user?.id;

   return id && isValidObjectId(id) ? id : null;
}

function generateTicketNumber(): string {
   const year = new Date().getFullYear();
   const random = randomUUID()
      .replace(/-/g, "")
      .slice(0, 10)
      .toUpperCase();

   return `FC-TKT-${year}-${random}`;
}

function validAttachments(attachments: string[] = []): boolean {
   return attachments.every((url) => {
      try {
         return new URL(url).protocol === "https:";
      } catch {
         return false;
      }
   });
}

// ==========================================
// CLIENT: CREATE TICKET
// ==========================================

export async function createTicket(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = getClientId(req);

      if (!clientId) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const parsed = createTicketSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;
      const clientObjectId = new Types.ObjectId(clientId);

      const ticket = await Support.create({
         ticketNumber: generateTicketNumber(),
         client: clientObjectId,
         subject: data.subject,
         description: data.description,
         category: data.category ?? "general",
         priority: data.priority ?? "medium",
         status: "open",
         messages: [
            {
               sender: clientObjectId,
               senderRole: "client",
               message: data.description,
               attachments: [],
               createdAt: new Date(),
            },
         ],
         lastMessageAt: new Date(),
      });

      res.status(201).json({
         success: true,
         message: "Support ticket created successfully.",
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create support ticket error");

      res.status(500).json({
         success: false,
         message: "Unable to create support ticket.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL TICKETS
// ==========================================

export async function getAllTickets(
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

      const filter: Record<string, unknown> = {};

      const allowedStatuses = [
         "open",
         "in_progress",
         "waiting_for_client",
         "resolved",
         "closed",
      ];

      const allowedPriorities = [
         "low",
         "medium",
         "high",
         "urgent",
      ];

      if (typeof req.query.status === "string") {
         if (!allowedStatuses.includes(req.query.status)) {
            res.status(400).json({
               success: false,
               message: "Invalid ticket status.",
            });
            return;
         }

         filter.status = req.query.status;
      }

      if (typeof req.query.priority === "string") {
         if (!allowedPriorities.includes(req.query.priority)) {
            res.status(400).json({
               success: false,
               message: "Invalid ticket priority.",
            });
            return;
         }

         filter.priority = req.query.priority;
      }

      if (typeof req.query.clientId === "string") {
         if (!isValidObjectId(req.query.clientId)) {
            res.status(400).json({
               success: false,
               message: "Invalid client ID.",
            });
            return;
         }

         filter.client = new Types.ObjectId(req.query.clientId);
      }

      const [tickets, total] = await Promise.all([
         Support.find(filter)
            .populate(
               "client",
               "firstName lastName email companyName"
            )
            .populate(
               "assignedTo",
               "firstName lastName email"
            )
            .populate(
               "messages.sender",
               "firstName lastName role"
            )
            .sort({ lastMessageAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Support.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            tickets,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get support tickets error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve support tickets.",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE TICKET
// ==========================================

export async function getTicketById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const ticketId = getTicketId(req);

      if (!isValidObjectId(ticketId)) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket ID.",
         });
         return;
      }

      const ticket = await Support.findById(ticketId)
         .populate(
            "client",
            "firstName lastName email companyName"
         )
         .populate(
            "assignedTo",
            "firstName lastName email"
         )
         .populate(
            "messages.sender",
            "firstName lastName role"
         );

      if (!ticket) {
         res.status(404).json({
            success: false,
            message: "Ticket not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get ticket details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve ticket.",
      });
   }
}

// ==========================================
// CLIENT: GET MY TICKETS
// ==========================================

export async function getMyTickets(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = getClientId(req);

      if (!clientId) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(
         100,
         Math.max(1, Number(req.query.limit) || 10)
      );
      const skip = (page - 1) * limit;

      const filter = {
         client: new Types.ObjectId(clientId),
      };

      const [tickets, total] = await Promise.all([
         Support.find(filter)
            .select("-messages")
            .populate("assignedTo", "firstName lastName")
            .sort({ lastMessageAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Support.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            tickets,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client tickets error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve your tickets.",
      });
   }
}

// ==========================================
// CLIENT: GET MY SINGLE TICKET
// ==========================================

export async function getMyTicketById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = getClientId(req);
      const ticketId = getTicketId(req);

      if (!clientId) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      if (!isValidObjectId(ticketId)) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket ID.",
         });
         return;
      }

      const ticket = await Support.findOne({
         _id: ticketId,
         client: new Types.ObjectId(clientId),
      })
         .populate("assignedTo", "firstName lastName")
         .populate(
            "messages.sender",
            "firstName lastName role"
         );

      if (!ticket) {
         res.status(404).json({
            success: false,
            message: "Ticket not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client ticket error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve ticket.",
      });
   }
}

// ==========================================
// ADMIN + CLIENT: REPLY TO TICKET
// ==========================================

export async function replyToTicket(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const userId = req.user?.id;
      const role = req.user?.role;
      const ticketId = getTicketId(req);

      if (
         !userId ||
         !isValidObjectId(userId) ||
         (role !== "admin" && role !== "client")
      ) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      if (!isValidObjectId(ticketId)) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket ID.",
         });
         return;
      }

      const parsed = replySchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid reply.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const attachments = parsed.data.attachments ?? [];

      if (!validAttachments(attachments)) {
         res.status(400).json({
            success: false,
            message: "Only secure HTTPS attachment URLs are allowed.",
         });
         return;
      }

      const filter: Record<string, unknown> = {
         _id: ticketId,
      };

      if (role === "client") {
         filter.client = new Types.ObjectId(userId);
      }

      const ticket = await Support.findOne(filter);

      if (!ticket) {
         res.status(404).json({
            success: false,
            message: "Ticket not found.",
         });
         return;
      }

      if (
         ticket.status === "closed" ||
         ticket.status === "resolved"
      ) {
         res.status(409).json({
            success: false,
            message: "This ticket is closed for replies.",
         });
         return;
      }

      const now = new Date();

      ticket.messages.push({
         sender: new Types.ObjectId(userId),
         senderRole: role,
         message: parsed.data.message,
         attachments,
         createdAt: now,
      });

      ticket.lastMessageAt = now;

      if (role === "client") {
         ticket.status = "in_progress";
      } else {
         ticket.status = "waiting_for_client";
      }

      await ticket.save();

      res.status(200).json({
         success: true,
         message: "Reply sent successfully.",
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Reply to ticket error");

      res.status(500).json({
         success: false,
         message: "Unable to send reply.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE TICKET STATUS
// ==========================================

export async function updateTicketStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const ticketId = getTicketId(req);

      if (!isValidObjectId(ticketId)) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket ID.",
         });
         return;
      }

      const parsed = statusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket status.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const ticket = await Support.findById(ticketId);

      if (!ticket) {
         res.status(404).json({
            success: false,
            message: "Ticket not found.",
         });
         return;
      }

      const now = new Date();
      ticket.status = parsed.data.status;

      if (ticket.status === "resolved") {
         ticket.resolvedAt = now;
         ticket.closedAt = null;
      } else if (ticket.status === "closed") {
         ticket.closedAt = now;
      } else {
         ticket.resolvedAt = null;
         ticket.closedAt = null;
      }

      await ticket.save();

      res.status(200).json({
         success: true,
         message: "Ticket status updated successfully.",
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update ticket status error");

      res.status(500).json({
         success: false,
         message: "Unable to update ticket status.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE TICKET PRIORITY
// ==========================================

export async function updateTicketPriority(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const ticketId = getTicketId(req);

      if (!isValidObjectId(ticketId)) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket ID.",
         });
         return;
      }

      const parsed = prioritySchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket priority.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const ticket = await Support.findByIdAndUpdate(
         ticketId,
         { $set: { priority: parsed.data.priority } },
         { new: true, runValidators: true }
      );

      if (!ticket) {
         res.status(404).json({
            success: false,
            message: "Ticket not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Ticket priority updated successfully.",
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update ticket priority error");

      res.status(500).json({
         success: false,
         message: "Unable to update ticket priority.",
      });
   }
}

// ==========================================
// ADMIN: ASSIGN TICKET
// ==========================================

export async function assignTicket(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const ticketId = getTicketId(req);

      if (!isValidObjectId(ticketId)) {
         res.status(400).json({
            success: false,
            message: "Invalid ticket ID.",
         });
         return;
      }

      const parsed = assignSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid admin ID.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const admin = await User.findOne({
         _id: parsed.data.adminId,
         role: "admin",
         status: "active",
      }).select("_id");

      if (!admin) {
         res.status(404).json({
            success: false,
            message: "Active admin not found.",
         });
         return;
      }

      const ticket = await Support.findByIdAndUpdate(
         ticketId,
         { $set: { assignedTo: admin._id } },
         { new: true, runValidators: true }
      ).populate("assignedTo", "firstName lastName email");

      if (!ticket) {
         res.status(404).json({
            success: false,
            message: "Ticket not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Ticket assigned successfully.",
         data: { ticket },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Assign ticket error");

      res.status(500).json({
         success: false,
         message: "Unable to assign ticket.",
      });
   }
}
