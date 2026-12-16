
import {
   Schema,
   model,
   models,
   type Model,
} from "mongoose";

export type CertificateStatus = "draft" | "published" | "archived";

export interface ICertificate {
   title: string;
   slug: string;
   issuingOrganization: string;

   certificateNumber?: string;
   description?: string;

   category: string;

   imageUrl: string;
   credentialUrl?: string;

   issueDate: Date;
   expiryDate?: Date | null;

   isVerified: boolean;
   isFeatured: boolean;

   status: CertificateStatus;
   displayOrder: number;

   skills: string[];

   createdAt: Date;
   updatedAt: Date;
}

type CertificateModel = Model<ICertificate>;

const certificateSchema = new Schema<ICertificate, CertificateModel>(
   {
      title: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 200,
      },

      slug: {
         type: String,
         required: true,
         unique: true,
         lowercase: true,
         trim: true,
         maxlength: 220,
      },

      issuingOrganization: {
         type: String,
         required: true,
         trim: true,
         maxlength: 150,
      },

      certificateNumber: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      description: {
         type: String,
         trim: true,
         maxlength: 3000,
      },

      category: {
         type: String,
         required: true,
         trim: true,
         maxlength: 100,
         index: true,
      },

      imageUrl: {
         type: String,
         required: true,
         trim: true,
         maxlength: 2000,
      },

      credentialUrl: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      issueDate: {
         type: Date,
         required: true,
      },

      expiryDate: {
         type: Date,
         default: null,
      },

      isVerified: {
         type: Boolean,
         default: false,
      },

      isFeatured: {
         type: Boolean,
         default: false,
      },

      status: {
         type: String,
         enum: ["draft", "published", "archived"],
         default: "draft",
         index: true,
      },

      displayOrder: {
         type: Number,
         default: 0,
         min: 0,
      },

      skills: {
         type: [String],
         default: [],
         validate: {
            validator: (skills: string[]) =>
               skills.length <= 30 &&
               skills.every((skill) => skill.trim().length > 0),
            message: "Maximum 30 valid skills are allowed.",
         },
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

certificateSchema.index({ status: 1, displayOrder: 1 });
certificateSchema.index({ category: 1, status: 1 });
certificateSchema.index({ isFeatured: 1, status: 1 });

// ==========================================
// MODEL
// ==========================================

const Certificate =
   (models.Certificate as CertificateModel) ||
   model<ICertificate>("Certificate", certificateSchema);

export default Certificate;
