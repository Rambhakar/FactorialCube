
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";

// ==========================================
// PROJECT TYPES
// ==========================================

export type ProjectStatus =
   | "pending"
   | "planning"
   | "in-progress"
   | "on-hold"
   | "completed"
   | "cancelled";

export type ProjectPriority =
   | "low"
   | "medium"
   | "high"
   | "urgent";

export interface IProject {
   name: string;
   description: string;

   client: Types.ObjectId;

   category?: string;
   budget: number;
   currency: string;

   status: ProjectStatus;
   priority: ProjectPriority;
   progress: number;

   startDate?: Date | null;
   deadline?: Date | null;
   completedAt?: Date | null;

   technologies: string[];
   liveUrl?: string;
   repositoryUrl?: string;

   createdBy: Types.ObjectId;

   createdAt: Date;
   updatedAt: Date;
}

type ProjectModel = Model<IProject>;

// ==========================================
// PROJECT SCHEMA
// ==========================================

const projectSchema = new Schema<IProject, ProjectModel>(
   {
      name: {
         type: String,
         required: [true, "Project name is required"],
         trim: true,
         minlength: 2,
         maxlength: 150,
      },

      description: {
         type: String,
         required: [true, "Project description is required"],
         trim: true,
         maxlength: 5000,
      },

      client: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
      },

      category: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      budget: {
         type: Number,
         required: true,
         min: 0,
         default: 0,
      },

      currency: {
         type: String,
         default: "INR",
         uppercase: true,
         trim: true,
         maxlength: 3,
      },

      status: {
         type: String,
         enum: [
            "pending",
            "planning",
            "in-progress",
            "on-hold",
            "completed",
            "cancelled",
         ],
         default: "pending",
         index: true,
      },

      priority: {
         type: String,
         enum: ["low", "medium", "high", "urgent"],
         default: "medium",
         index: true,
      },

      progress: {
         type: Number,
         min: 0,
         max: 100,
         default: 0,
      },

      startDate: {
         type: Date,
         default: null,
      },

      deadline: {
         type: Date,
         default: null,
      },

      completedAt: {
         type: Date,
         default: null,
      },

      technologies: {
         type: [String],
         default: [],
      },

      liveUrl: {
         type: String,
         trim: true,
         maxlength: 2048,
      },

      repositoryUrl: {
         type: String,
         trim: true,
         maxlength: 2048,
      },

      createdBy: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
   }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

projectSchema.index({ client: 1, createdAt: -1 });
projectSchema.index({ status: 1, priority: 1 });
projectSchema.index({ deadline: 1 });

// ==========================================
// EXPORT MODEL
// ==========================================

const Project =
   (models.Project as ProjectModel) ||
   model<IProject>("Project", projectSchema);

export default Project;
