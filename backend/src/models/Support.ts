
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";
import { randomBytes } from "node:crypto";

// ==========================================
// SUPPORT TYPES
// ==========================================

export type SupportStatus =
   | "open"
   | "in_progress"
   | "waiting_for_client"
   | "resolved"
   | "closed";

export type SupportPriority =
   | "low"
   | "medium"
   | "high"
   | "urgent";

export type SupportCategory =
   | "general"
   | "technical"
   | "billing"
   | "project"
   | "website"
   | "other";

export type SupportSenderRole = "admin" | "client";

// ==========================================
// MESSAGE INTERFACE
// ==========================================

export interface ISupportMessage {
   sender: Types.ObjectId;
   senderRole: SupportSenderRole;
   message: string;
   attachments: string[];
   createdAt: Date;
}

// ==========================================
// SUPPORT TICKET INTERFACE
// ==========================================

export interface ISupport {
   ticketNumber: string;
   client: Types.ObjectId;
   subject: string;
   description: string;
   category: SupportCategory;
   priority: SupportPriority;
   status: SupportStatus;
   messages: ISupportMessage[];
   assignedTo: Types.ObjectId | null;
   resolvedAt: Date | null;
   closedAt: Date | null;
   lastMessageAt: Date;
   createdAt: Date;
   updatedAt: Date;
}

type SupportModel = Model<ISupport>;

// ==========================================
// MESSAGE SCHEMA
// ==========================================

const messageSchema = new Schema<ISupportMessage>(
   {
      sender: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
      },

      senderRole: {
         type: String,
         enum: ["admin", "client"],
         required: true,
      },

      message: {
         type: String,
         required: true,
         trim: true,
         minlength: 1,
         maxlength: 5000,
      },

      attachments: {
         type: [String],
         default: [],
         validate: {
            validator: (files: string[]) =>
               Array.isArray(files) && files.length <= 5,
            message: "Maximum 5 attachments allowed.",
         },
      },
   },
   {
      timestamps: {
         createdAt: true,
         updatedAt: false,
      },
      _id: true,
   }
);

// ==========================================
// SUPPORT TICKET SCHEMA
// ==========================================

const supportSchema = new Schema<ISupport, SupportModel>(
   {
      ticketNumber: {
         type: String,
         required: true,
         unique: true,
         trim: true,
         maxlength: 60,
         immutable: true,
      },

      client: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
         immutable: true,
      },

      subject: {
         type: String,
         required: true,
         trim: true,
         minlength: 3,
         maxlength: 200,
      },

      description: {
         type: String,
         required: true,
         trim: true,
         minlength: 10,
         maxlength: 5000,
      },

      category: {
         type: String,
         enum: [
            "general",
            "technical",
            "billing",
            "project",
            "website",
            "other",
         ],
         default: "general",
         index: true,
      },

      priority: {
         type: String,
         enum: ["low", "medium", "high", "urgent"],
         default: "medium",
         index: true,
      },

      status: {
         type: String,
         enum: [
            "open",
            "in_progress",
            "waiting_for_client",
            "resolved",
            "closed",
         ],
         default: "open",
         index: true,
      },

      messages: {
         type: [messageSchema],
         default: [],
      },

      assignedTo: {
         type: Schema.Types.ObjectId,
         ref: "User",
         default: null,
         index: true,
      },

      resolvedAt: {
         type: Date,
         default: null,
      },

      closedAt: {
         type: Date,
         default: null,
      },

      lastMessageAt: {
         type: Date,
         default: Date.now,
         index: true,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
      minimize: false,
   }
);

// ==========================================
// AUTOMATIC TICKET NUMBER
// ==========================================

supportSchema.pre("validate", function () {
   if (!this.ticketNumber) {
      const uniqueCode = randomBytes(4)
         .toString("hex")
         .toUpperCase();

      this.ticketNumber = `FC-TKT-${Date.now()}-${uniqueCode}`;
   }
});

// ==========================================
// DATABASE INDEXES
// ==========================================

supportSchema.index({
   client: 1,
   createdAt: -1,
});

supportSchema.index({
   status: 1,
   priority: 1,
   lastMessageAt: -1,
});

supportSchema.index({
   assignedTo: 1,
   status: 1,
});

// ==========================================
// MODEL EXPORT
// ==========================================

const Support =
   (models.Support as SupportModel | undefined) ??
   model<ISupport, SupportModel>("Support", supportSchema);

export default Support;
