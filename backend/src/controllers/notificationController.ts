
import type { Request, Response } from "express";
import { isValidObjectId, Types } from "mongoose";
import { z } from "zod";

import Notification, {
   type INotification,
} from "../models/Notification.js";

import User from "../models/User.js";

// ==========================================
// VALIDATION
// ==========================================

const createNotificationSchema = z.object({
   recipient: z.string().refine(isValidObjectId, "Invalid recipient ID"),
   title: z.string().trim().min(2).max(200),
   message: z.string().trim().min(1).max(5000),

   type: z.enum([
      "general",
      "project",
      "invoice",
      "payment",
      "subscription",
      "support",
      "system",
      "security",
   ]).optional(),

   channel: z.enum([
      "in_app",
      "email",
      "whatsapp",
      "sms",
   ]).default("in_app"),

   actionUrl: z.string().trim().max(2000).optional(),
   relatedModel: z.string().trim().max(100).optional(),
   relatedId: z.string().refine(isValidObjectId).optional(),

   metadata: z.record(z.string(), z.unknown()).optional(),
});

// ==========================================
// HELPERS
// ==========================================

function getUserId(req: Request): string | null {
   const userId = req.user?.id;

   if (!userId || !isValidObjectId(userId)) {
      return null;
   }

   return userId;
}

function getNotificationId(req: Request): string | null {
   const id = req.params.notificationId;

   if (typeof id !== "string" || !isValidObjectId(id)) {
      return null;
   }

   return id;
}

function getPagination(req: Request) {
   const page = Math.max(1, Number(req.query.page) || 1);
   const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 20)
   );

   return {
      page,
      limit,
      skip: (page - 1) * limit,
   };
}

// ==========================================
// ADMIN: CREATE NOTIFICATION
// ==========================================

export async function createNotification(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const validation = createNotificationSchema.safeParse(req.body);

      if (!validation.success) {
         res.status(400).json({
            success: false,
            message: "Invalid notification data",
            errors: validation.error.flatten(),
         });
         return;
      }

      const data = validation.data;

      const recipient = await User.findById(data.recipient)
         .select("_id email phone status")
         .lean();

      if (!recipient || recipient.status !== "active") {
         res.status(404).json({
            success: false,
            message: "Active recipient not found",
         });
         return;
      }

      const creatorId = getUserId(req);

      if (!creatorId) {
         res.status(401).json({
            success: false,
            message: "Authenticated user not found",
         });
         return;
      }

      const notification = await Notification.create({
         recipient: new Types.ObjectId(data.recipient),
         createdBy: new Types.ObjectId(creatorId),

         title: data.title,
         message: data.message,

         type: data.type || "general",
         channel: data.channel,

         status: data.channel === "in_app" ? "sent" : "queued",
         sentAt: data.channel === "in_app" ? new Date() : null,

         recipientEmail: recipient.email,
         recipientPhone: recipient.phone,

         actionUrl: data.actionUrl,
         relatedModel: data.relatedModel,

         relatedId: data.relatedId
            ? new Types.ObjectId(data.relatedId)
            : null,

         metadata: data.metadata || {},
      });

      res.status(201).json({
         success: true,
         message:
            data.channel === "in_app"
               ? "In-app notification created successfully"
               : "Notification queued for delivery",
         data: notification,
      });
   } catch (error) {
      console.error("Create notification error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to create notification",
      });
   }
}

// ==========================================
// ADMIN: GET ALL NOTIFICATIONS
// ==========================================

export async function getAllNotifications(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const { page, limit, skip } = getPagination(req);

      const filter: {
         status?: INotification["status"];
         channel?: INotification["channel"];
      } = {};

      if (req.query.status) {
         const allowedStatuses = [
            "queued",
            "sending",
            "sent",
            "delivered",
            "read",
            "failed",
         ];

         if (!allowedStatuses.includes(String(req.query.status))) {
            res.status(400).json({
               success: false,
               message: "Invalid notification status",
            });
            return;
         }

         filter.status = req.query.status as INotification["status"];
      }

      if (req.query.channel) {
         const allowedChannels = [
            "in_app",
            "email",
            "whatsapp",
            "sms",
         ];

         if (!allowedChannels.includes(String(req.query.channel))) {
            res.status(400).json({
               success: false,
               message: "Invalid notification channel",
            });
            return;
         }

         filter.channel = req.query.channel as INotification["channel"];
      }

      const [notifications, total] = await Promise.all([
         Notification.find(filter)
            .populate("recipient", "firstName lastName email role")
            .populate("createdBy", "firstName lastName email")
            .select("-__v")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Notification.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: notifications,
         pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
         },
      });
   } catch (error) {
      console.error("Get all notifications error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch notifications",
      });
   }
}

// ==========================================
// USER: GET MY NOTIFICATIONS
// ==========================================

export async function getMyNotifications(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const userId = getUserId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "User authentication required",
         });
         return;
      }

      const { page, limit, skip } = getPagination(req);

      const filter = {
         recipient: new Types.ObjectId(userId),
         channel: "in_app" as const,
      };

      const unreadFilter = {
         ...filter,
         isRead: false,
      };

      const [notifications, total, unreadCount] = await Promise.all([
         Notification.find(filter)
            .select("-__v -metadata")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Notification.countDocuments(filter),

         Notification.countDocuments(unreadFilter),
      ]);

      res.status(200).json({
         success: true,
         data: notifications,
         unreadCount,
         pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
         },
      });
   } catch (error) {
      console.error("Get my notifications error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to fetch your notifications",
      });
   }
}

// ==========================================
// USER: MARK ONE NOTIFICATION AS READ
// ==========================================

export async function markNotificationAsRead(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const userId = getUserId(req);
      const notificationId = getNotificationId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "User authentication required",
         });
         return;
      }

      if (!notificationId) {
         res.status(400).json({
            success: false,
            message: "Invalid notification ID",
         });
         return;
      }

      const notification = await Notification.findOneAndUpdate(
         {
            _id: notificationId,
            recipient: new Types.ObjectId(userId),
            channel: "in_app",
         },
         {
            $set: {
               isRead: true,
               status: "read",
               readAt: new Date(),
            },
         },
         { new: true }
      ).select("-__v");

      if (!notification) {
         res.status(404).json({
            success: false,
            message: "Notification not found",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Notification marked as read",
         data: notification,
      });
   } catch (error) {
      console.error("Mark notification as read error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to update notification",
      });
   }
}

// ==========================================
// USER: MARK ALL NOTIFICATIONS AS READ
// ==========================================

export async function markAllNotificationsAsRead(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const userId = getUserId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "User authentication required",
         });
         return;
      }

      const result = await Notification.updateMany(
         {
            recipient: new Types.ObjectId(userId),
            channel: "in_app",
            isRead: false,
         },
         {
            $set: {
               isRead: true,
               status: "read",
               readAt: new Date(),
            },
         }
      );

      res.status(200).json({
         success: true,
         message: "All notifications marked as read",
         modifiedCount: result.modifiedCount,
      });
   } catch (error) {
      console.error("Mark all notifications as read error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to update notifications",
      });
   }
}

// ==========================================
// USER: DELETE MY NOTIFICATION
// ==========================================

export async function deleteMyNotification(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const userId = getUserId(req);
      const notificationId = getNotificationId(req);

      if (!userId) {
         res.status(401).json({
            success: false,
            message: "User authentication required",
         });
         return;
      }

      if (!notificationId) {
         res.status(400).json({
            success: false,
            message: "Invalid notification ID",
         });
         return;
      }

      const notification = await Notification.findOneAndDelete({
         _id: notificationId,
         recipient: new Types.ObjectId(userId),
         channel: "in_app",
      });

      if (!notification) {
         res.status(404).json({
            success: false,
            message: "Notification not found",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Notification deleted successfully",
      });
   } catch (error) {
      console.error("Delete notification error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to delete notification",
      });
   }
}

