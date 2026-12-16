
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";

export type TestimonialStatus = "draft" | "published" | "archived";

export interface ITestimonial {
   clientName: string;
   clientRole?: string;
   companyName?: string;

   clientImage?: string;

   rating: number;
   review: string;

   project?: Types.ObjectId | null;
   projectName?: string;

   companyLogo?: string;

   isVerified: boolean;
   isFeatured: boolean;

   status: TestimonialStatus;
   displayOrder: number;

   testimonialDate?: Date | null;

   createdAt: Date;
   updatedAt: Date;
}

type TestimonialModel = Model<ITestimonial>;

const testimonialSchema = new Schema<ITestimonial, TestimonialModel>(
   {
      clientName: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 150,
      },

      clientRole: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      companyName: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      clientImage: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      rating: {
         type: Number,
         required: true,
         min: 1,
         max: 5,
      },

      review: {
         type: String,
         required: true,
         trim: true,
         minlength: 5,
         maxlength: 3000,
      },

      project: {
         type: Schema.Types.ObjectId,
         ref: "Project",
         default: null,
      },

      projectName: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      companyLogo: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      isVerified: {
         type: Boolean,
         default: false,
      },

      isFeatured: {
         type: Boolean,
         default: false,
         index: true,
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

      testimonialDate: {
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

testimonialSchema.index({ status: 1, displayOrder: 1 });
testimonialSchema.index({ isFeatured: 1, status: 1 });
testimonialSchema.index({ project: 1 });

// ==========================================
// MODEL
// ==========================================

const Testimonial =
   (models.Testimonial as TestimonialModel) ||
   model<ITestimonial>("Testimonial", testimonialSchema);

export default Testimonial;




