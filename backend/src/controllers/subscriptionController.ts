
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import Subscription from "../models/Subscription.js";
import User from "../models/User.js";

// ==========================================
// VALIDATION
// ==========================================

const createSubscriptionSchema = z.object({
   clientId: z.string().refine(isValidObjectId, "Invalid client ID"),
   planId: z.string().refine(isValidObjectId, "Invalid plan ID"),
   planName: z.string().trim().min(2).max(150),
   description: z.string().trim().max(1000).optional(),
   billingCycle: z.enum(["monthly", "quarterly", "yearly"]),
   amount: z.number().min(0).max(100000000),
   startDate: z.coerce.date(),
   currentPeriodStart: z.coerce.date(),
   currentPeriodEnd: z.coerce.date(),
   trialStartDate: z.coerce.date().optional(),
   trialEndDate: z.coerce.date().optional(),
   autoRenew: z.boolean().optional(),
   notes: z.string().trim().max(2000).optional(),
});

const updateSubscriptionSchema = z.object({
   planName: z.string().trim().min(2).max(150).optional(),
   description: z.string().trim().max(1000).optional(),
   billingCycle: z.enum(["monthly", "quarterly", "yearly"]).optional(),
   amount: z.number().min(0).max(100000000).optional(),
   autoRenew: z.boolean().optional(),
   notes: z.string().trim().max(2000).optional(),
});

const statusSchema = z.object({
   status: z.enum(["active", "paused", "cancelled", "expired", "past_due"]),
   cancellationReason: z.string().trim().max(1000).optional(),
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

function getSubscriptionId(req: Request): string {
   return String(req.params.subscriptionId ?? "");
}

function generateSubscriptionNumber(): string {
   const year = new Date().getFullYear();
   const random = randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();

   return `FC-SUB-${year}-${random}`;
}

// ==========================================
// ADMIN: CREATE SUBSCRIPTION
// POST /api/v1/admin/subscriptions
// ==========================================

export async function createSubscription(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = createSubscriptionSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid subscription details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      if (data.currentPeriodEnd <= data.currentPeriodStart) {
         res.status(400).json({
            success: false,
            message: "Period end must be after period start.",
         });
         return;
      }

      if (data.startDate > data.currentPeriodStart) {
         res.status(400).json({
            success: false,
            message: "Subscription start date cannot be after the current period start.",
         });
         return;
      }

      if (
         data.trialStartDate &&
         data.trialEndDate &&
         data.trialEndDate <= data.trialStartDate
      ) {
         res.status(400).json({
            success: false,
            message: "Trial end date must be after trial start date.",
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

      const subscription = await Subscription.create({
         subscriptionNumber: generateSubscriptionNumber(),
         client: client._id,
         plan: data.planId,
         planName: data.planName,
         description: data.description,
         billingCycle: data.billingCycle,
         amount: data.amount,
         currency: "INR",
         status: data.trialEndDate ? "trial" : "active",
         startDate: data.startDate,
         currentPeriodStart: data.currentPeriodStart,
         currentPeriodEnd: data.currentPeriodEnd,
         nextBillingDate: data.currentPeriodEnd,
         trialStartDate: data.trialStartDate ?? null,
         trialEndDate: data.trialEndDate ?? null,
         autoRenew: data.autoRenew ?? true,
         notes: data.notes,
         createdBy: req.user!.id,
      });

      res.status(201).json({
         success: true,
         message: "Subscription created successfully.",
         data: { subscription },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create subscription error");

      res.status(500).json({
         success: false,
         message: "Unable to create subscription.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL SUBSCRIPTIONS
// GET /api/v1/admin/subscriptions
// ==========================================

export async function getAllSubscriptions(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};

      const allowedStatuses = [
         "trial",
         "active",
         "past_due",
         "paused",
         "cancelled",
         "expired",
      ];

      if (typeof req.query.status === "string") {
         if (!allowedStatuses.includes(req.query.status)) {
            res.status(400).json({
               success: false,
               message: "Invalid subscription status.",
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

      const [subscriptions, total] = await Promise.all([
         Subscription.find(filter)
            .populate("client", "firstName lastName email companyName")
            .populate("plan")
            .populate("lastPayment")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Subscription.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            subscriptions,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get subscriptions error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve subscriptions.",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE SUBSCRIPTION
// GET /api/v1/admin/subscriptions/:subscriptionId
// ==========================================

export async function getSubscriptionById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const subscriptionId = getSubscriptionId(req);

      if (!isValidObjectId(subscriptionId)) {
         res.status(400).json({
            success: false,
            message: "Invalid subscription ID.",
         });
         return;
      }

      const subscription = await Subscription.findById(subscriptionId)
         .populate("client", "firstName lastName email companyName phone")
         .populate("plan")
         .populate("lastPayment")
         .populate("createdBy", "firstName lastName");

      if (!subscription) {
         res.status(404).json({
            success: false,
            message: "Subscription not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { subscription },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get subscription details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve subscription.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE SUBSCRIPTION
// PATCH /api/v1/admin/subscriptions/:subscriptionId
// ==========================================

export async function updateSubscription(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const subscriptionId = getSubscriptionId(req);

      if (!isValidObjectId(subscriptionId)) {
         res.status(400).json({
            success: false,
            message: "Invalid subscription ID.",
         });
         return;
      }

      const parsed = updateSubscriptionSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid update details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const subscription = await Subscription.findById(subscriptionId);

      if (!subscription) {
         res.status(404).json({
            success: false,
            message: "Subscription not found.",
         });
         return;
      }

      if (["cancelled", "expired"].includes(subscription.status)) {
         res.status(409).json({
            success: false,
            message: "Cancelled or expired subscriptions cannot be updated.",
         });
         return;
      }

      Object.assign(subscription, parsed.data);

      await subscription.save();

      res.status(200).json({
         success: true,
         message: "Subscription updated successfully.",
         data: { subscription },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update subscription error");

      res.status(500).json({
         success: false,
         message: "Unable to update subscription.",
      });
   }
}

// ==========================================
// ADMIN: UPDATE SUBSCRIPTION STATUS
// PATCH /api/v1/admin/subscriptions/:subscriptionId/status
// ==========================================

export async function updateSubscriptionStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const subscriptionId = getSubscriptionId(req);

      if (!isValidObjectId(subscriptionId)) {
         res.status(400).json({
            success: false,
            message: "Invalid subscription ID.",
         });
         return;
      }

      const parsed = statusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid subscription status.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const subscription = await Subscription.findById(subscriptionId);

      if (!subscription) {
         res.status(404).json({
            success: false,
            message: "Subscription not found.",
         });
         return;
      }

      const { status, cancellationReason } = parsed.data;

      if (subscription.status === "cancelled" || subscription.status === "expired") {
         res.status(409).json({
            success: false,
            message: "This subscription is already closed.",
         });
         return;
      }

      subscription.status = status;

      if (status === "cancelled") {
         subscription.cancelledAt = new Date();
         subscription.autoRenew = false;
         subscription.cancellationReason = cancellationReason;
      }

      if (status === "expired") {
         subscription.autoRenew = false;
      }

      await subscription.save();

      res.status(200).json({
         success: true,
         message: "Subscription status updated successfully.",
         data: { subscription },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update subscription status error");

      res.status(500).json({
         success: false,
         message: "Unable to update subscription status.",
      });
   }
}

// ==========================================
// CLIENT: GET MY SUBSCRIPTION
// GET /api/v1/client/subscriptions
// ==========================================

export async function getMySubscriptions(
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

      const subscriptions = await Subscription.find({
         client: clientId,
      })
         .populate("plan")
         .populate("lastPayment")
         .sort({ createdAt: -1 })
         .lean();

      res.status(200).json({
         success: true,
         data: { subscriptions },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client subscriptions error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve your subscriptions.",
      });
   }
}

// ==========================================
// CLIENT: GET MY SINGLE SUBSCRIPTION
// GET /api/v1/client/subscriptions/:subscriptionId
// ==========================================

export async function getMySubscriptionById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;
      const subscriptionId = getSubscriptionId(req);

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      if (!isValidObjectId(subscriptionId)) {
         res.status(400).json({
            success: false,
            message: "Invalid subscription ID.",
         });
         return;
      }

      const subscription = await Subscription.findOne({
         _id: subscriptionId,
         client: clientId,
      })
         .populate("plan")
         .populate("lastPayment");

      if (!subscription) {
         res.status(404).json({
            success: false,
            message: "Subscription not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { subscription },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client subscription error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve subscription.",
      });
   }
}
