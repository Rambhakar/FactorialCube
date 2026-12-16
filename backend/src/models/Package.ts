
import {
   Schema,
   model,
   models,
   type Model,
} from "mongoose";

export type PackageBillingCycle =
   | "one_time"
   | "monthly"
   | "quarterly"
   | "yearly";

export type PackageStatus = "active" | "inactive" | "archived";

export interface IPackage {
   name: string;
   slug: string;
   description: string;

   category: string;

   price: number;
   currency: string;
   billingCycle: PackageBillingCycle;

   features: string[];

   setupFee: number;
   discount: number;

   isPopular: boolean;
   isFeatured: boolean;

   status: PackageStatus;

   displayOrder: number;

   deliveryDays?: number;
   revisions?: number;

   createdAt: Date;
   updatedAt: Date;
}

type PackageModel = Model<IPackage>;

const packageSchema = new Schema<IPackage, PackageModel>(
   {
      name: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 150,
      },

      slug: {
         type: String,
         required: true,
         unique: true,
         trim: true,
         lowercase: true,
         maxlength: 180,
      },

      description: {
         type: String,
         required: true,
         trim: true,
         maxlength: 2000,
      },

      category: {
         type: String,
         required: true,
         trim: true,
         maxlength: 100,
         index: true,
      },

      price: {
         type: Number,
         required: true,
         min: 0,
      },

      currency: {
         type: String,
         default: "INR",
         uppercase: true,
         trim: true,
         maxlength: 3,
      },

      billingCycle: {
         type: String,
         enum: ["one_time", "monthly", "quarterly", "yearly"],
         default: "one_time",
         required: true,
      },

      features: {
         type: [String],
         default: [],
         validate: {
            validator: (features: string[]) =>
               features.length <= 50 &&
               features.every((feature) => feature.trim().length > 0),
            message: "Maximum 50 valid features are allowed.",
         },
      },

      setupFee: {
         type: Number,
         default: 0,
         min: 0,
      },

      discount: {
         type: Number,
         default: 0,
         min: 0,
         max: 100,
      },

      isPopular: {
         type: Boolean,
         default: false,
      },

      isFeatured: {
         type: Boolean,
         default: false,
      },

      status: {
         type: String,
         enum: ["active", "inactive", "archived"],
         default: "active",
         index: true,
      },

      displayOrder: {
         type: Number,
         default: 0,
         min: 0,
      },

      deliveryDays: {
         type: Number,
         min: 1,
         default: null,
      },

      revisions: {
         type: Number,
         min: 0,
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

packageSchema.index({ status: 1, displayOrder: 1 });
packageSchema.index({ category: 1, status: 1 });

// ==========================================
// MODEL
// ==========================================

const Package =
   (models.Package as PackageModel) ||
   model<IPackage>("Package", packageSchema);

export default Package;
