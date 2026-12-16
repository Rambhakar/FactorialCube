
import mongoose, { Document, Model, Schema } from "mongoose";

export type ServiceBillingCycle =
   | "one_time"
   | "monthly"
   | "quarterly"
   | "yearly";

export type ServiceStatus =
   | "active"
   | "inactive"
   | "archived";

export interface IService extends Document {
   name: string;
   slug: string;
   category: string;
   description: string;
   price: number;
   currency: string;
   billingCycle: ServiceBillingCycle;
   features: string[];
   status: ServiceStatus;
   isFeatured: boolean;
   displayOrder: number;
   createdAt: Date;
   updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
   {
      name: {
         type: String,
         required: [true, "Service name is required"],
         trim: true,
         maxlength: [120, "Service name cannot exceed 120 characters"],
      },

      slug: {
         type: String,
         required: [true, "Service slug is required"],
         unique: true,
         trim: true,
         lowercase: true,
      },

      category: {
         type: String,
         required: [true, "Service category is required"],
         trim: true,
      },

      description: {
         type: String,
         required: [true, "Service description is required"],
         trim: true,
         maxlength: [2000, "Description cannot exceed 2000 characters"],
      },

      price: {
         type: Number,
         required: [true, "Service price is required"],
         min: [0, "Price cannot be negative"],
      },

      currency: {
         type: String,
         default: "INR",
         uppercase: true,
         trim: true,
      },

      billingCycle: {
         type: String,
         enum: ["one_time", "monthly", "quarterly", "yearly"],
         default: "one_time",
      },

      features: {
         type: [String],
         default: [],
      },

      status: {
         type: String,
         enum: ["active", "inactive", "archived"],
         default: "active",
      },

      isFeatured: {
         type: Boolean,
         default: false,
      },

      displayOrder: {
         type: Number,
         default: 0,
         min: 0,
      },
   },
   {
      timestamps: true,
      versionKey: false,
   }
);

// INDEXES
serviceSchema.index({ status: 1, displayOrder: 1 });
serviceSchema.index({ category: 1 });
serviceSchema.index({ isFeatured: 1, status: 1 });

const Service: Model<IService> =
   mongoose.models.Service ||
   mongoose.model<IService>("Service", serviceSchema);

export default Service;
