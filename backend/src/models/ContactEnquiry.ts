
import {
   model,
   models,
   Schema,
   type InferSchemaType,
} from "mongoose";

const ContactEnquirySchema = new Schema(
   {
      // Customer Name
      name: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 100,
      },

      // Customer Email
      email: {
         type: String,
         required: true,
         trim: true,
         lowercase: true,
         maxlength: 254,
      },

      // Customer Phone Number
      phone: {
         type: String,
         required: true,
         trim: true,
         minlength: 7,
         maxlength: 20,
      },

      // Requested Service
      service: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 100,
      },

      // Project Description
      projectDetails: {
         type: String,
         required: true,
         trim: true,
         minlength: 10,
         maxlength: 5000,
      },

      // Enquiry Status
      status: {
         type: String,
         enum: [
            "new",
            "contacted",
            "in_progress",
            "converted",
            "closed",
         ],
         default: "new",
      },

      // Request Information
      ipAddress: {
         type: String,
         maxlength: 64,
      },

      userAgent: {
         type: String,
         maxlength: 512,
      },
   },
   {
      timestamps: true,
      versionKey: false,
   }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

ContactEnquirySchema.index({
   status: 1,
   createdAt: -1,
});

ContactEnquirySchema.index({
   phone: 1,
});

ContactEnquirySchema.index({
   email: 1,
});

// ==========================================
// TYPES
// ==========================================

export type ContactEnquiryRecord =
   InferSchemaType<typeof ContactEnquirySchema>;

// ==========================================
// MODEL
// ==========================================

const ContactEnquiry =
   models.ContactEnquiry ||
   model("ContactEnquiry", ContactEnquirySchema);

export default ContactEnquiry;
