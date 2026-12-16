
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";

export type NotificationChannel =
   | "in_app"
   | "email"
   | "whatsapp"
   | "sms";

export type NotificationStatus =
   | "queued"
   | "sending"
   | "sent"
   | "delivered"
   | "read"
   | "failed";

export type NotificationType =
   | "general"
   | "project"
   | "invoice"
   | "payment"
   | "subscription"
   | "support"
   | "system"
   | "security";

export interface INotification {
   recipient: Types.ObjectId;
   createdBy?: Types.ObjectId | null;

   title: string;
   message: string;

   type: NotificationType;
   channel: NotificationChannel;
   status: NotificationStatus;

   recipientEmail?: string;
   recipientPhone?: string;

   actionUrl?: string;

   relatedModel?: string;
   relatedId?: Types.ObjectId | null;

   metadata?: Record<string, unknown>;

   isRead: boolean;
   readAt?: Date | null;

   sentAt?: Date | null;
   deliveredAt?: Date | null;

   failureReason?: string;

   scheduledAt?: Date | null;

   createdAt: Date;
   updatedAt: Date;
}

type NotificationModel = Model<INotification>;

const notificationSchema = new Schema<
   INotification,
   NotificationModel
>(
   {
      recipient: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
      },

      createdBy: {
         type: Schema.Types.ObjectId,
         ref: "User",
         default: null,
      },

      title: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 200,
      },

      message: {
         type: String,
         required: true,
         trim: true,
         minlength: 1,
         maxlength: 5000,
      },

      type: {
         type: String,
         enum: [
            "general",
            "project",
            "invoice",
            "payment",
            "subscription",
            "support",
            "system",
            "security",
         ],
         default: "general",
         index: true,
      },

      channel: {
         type: String,
         enum: ["in_app", "email", "whatsapp", "sms"],
         required: true,
         index: true,
      },

      status: {
         type: String,
         enum: [
            "queued",
            "sending",
            "sent",
            "delivered",
            "read",
            "failed",
         ],
         default: "queued",
         index: true,
      },

      recipientEmail: {
         type: String,
         trim: true,
         lowercase: true,
         maxlength: 254,
      },

      recipientPhone: {
         type: String,
         trim: true,
         maxlength: 20,
      },

      actionUrl: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      relatedModel: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      relatedId: {
         type: Schema.Types.ObjectId,
         default: null,
      },

      metadata: {
         type: Schema.Types.Mixed,
         default: {},
      },

      isRead: {
         type: Boolean,
         default: false,
         index: true,
      },

      readAt: {
         type: Date,
         default: null,
      },

      sentAt: {
         type: Date,
         default: null,
      },

      deliveredAt: {
         type: Date,
         default: null,
      },

      failureReason: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      scheduledAt: {
         type: Date,
         default: null,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
   }
);

// ==========================================
// INDEXES
// ==========================================

notificationSchema.index({
   recipient: 1,
   createdAt: -1,
});

notificationSchema.index({
   recipient: 1,
   isRead: 1,
});

notificationSchema.index({
   channel: 1,
   status: 1,
   createdAt: -1,
});

notificationSchema.index({
   scheduledAt: 1,
   status: 1,
});

const Notification =
   (models.Notification as NotificationModel) ||
   model<INotification>("Notification", notificationSchema);

export default Notification;
