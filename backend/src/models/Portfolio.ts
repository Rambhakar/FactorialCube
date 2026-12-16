import { Schema, model, models, type Model } from "mongoose";

export type PortfolioStatus = "draft" | "published" | "archived";

export interface IPortfolio {
   title: string;
   slug: string;
   shortDescription: string;
   description: string;
   category: string;
   clientName?: string;
   thumbnail: string;
   images: string[];
   technologies: string[];
   liveUrl?: string;
   repositoryUrl?: string;
   projectDate?: Date | null;
   completionDate?: Date | null;
   status: PortfolioStatus;
   isFeatured: boolean;
   displayOrder: number;
   seoTitle?: string;
   seoDescription?: string;
   createdAt: Date;
   updatedAt: Date;
}

type PortfolioModel = Model<IPortfolio>;

const portfolioSchema = new Schema<IPortfolio, PortfolioModel>(
   {
      title: {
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
      shortDescription: {
         type: String,
         required: true,
         trim: true,
         maxlength: 300,
      },
      description: {
         type: String,
         required: true,
         trim: true,
         maxlength: 10000,
      },
      category: {
         type: String,
         required: true,
         trim: true,
         maxlength: 100,
         index: true,
      },
      clientName: {
         type: String,
         trim: true,
         maxlength: 150,
      },
      // Compressed base64 image data URLs can be up to 500 KB.
      // Normal HTTP(S) image URLs continue to be supported.
      thumbnail: {
         type: String,
         required: true,
         trim: true,
         maxlength: 500000,
      },
      images: {
         type: [String],
         default: [],
         validate: {
            validator: (images: string[]) =>
               images.length <= 20 &&
               images.every(
                  (image) =>
                     typeof image === "string" &&
                     image.trim().length > 0 &&
                     image.length <= 500000
               ),
            message: "Images must contain at most 20 valid images.",
         },
      },
      technologies: {
         type: [String],
         default: [],
         validate: {
            validator: (technologies: string[]) =>
               technologies.length <= 30 &&
               technologies.every(
                  (technology) =>
                     typeof technology === "string" &&
                     technology.trim().length > 0 &&
                     technology.length <= 100
               ),
            message: "Technologies must contain at most 30 valid values.",
         },
      },
      liveUrl: {
         type: String,
         trim: true,
         maxlength: 2000,
      },
      repositoryUrl: {
         type: String,
         trim: true,
         maxlength: 2000,
      },
      projectDate: {
         type: Date,
         default: null,
      },
      completionDate: {
         type: Date,
         default: null,
      },
      status: {
         type: String,
         enum: ["draft", "published", "archived"],
         default: "draft",
         index: true,
      },
      isFeatured: {
         type: Boolean,
         default: false,
         index: true,
      },
      displayOrder: {
         type: Number,
         default: 0,
         min: 0,
      },
      seoTitle: {
         type: String,
         trim: true,
         maxlength: 70,
      },
      seoDescription: {
         type: String,
         trim: true,
         maxlength: 200,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
   }
);

portfolioSchema.index({ status: 1, displayOrder: 1 });
portfolioSchema.index({ category: 1, status: 1 });
portfolioSchema.index({ isFeatured: 1, status: 1 });

const Portfolio =
   (models.Portfolio as PortfolioModel) ||
   model<IPortfolio>("Portfolio", portfolioSchema);

export default Portfolio;
