
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
// import { notifyClientAboutProject } from "../services/clientNotificationService.js";

import Project from "../models/Project.js";
import User from "../models/User.js";

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const projectStatusSchema = z.enum([
   "pending",
   "planning",
   "in-progress",
   "on-hold",
   "completed",
   "cancelled",
]);

const projectPrioritySchema = z.enum([
   "low",
   "medium",
   "high",
   "urgent",
]);

const createProjectSchema = z.object({
   name: z.string().trim().min(2).max(150),
   description: z.string().trim().min(1).max(5000),
   clientId: z.string().refine(isValidObjectId, "Invalid client ID"),
   category: z.string().trim().max(100).optional(),
   budget: z.number().min(0),
   currency: z.string().length(3).default("INR"),
   priority: projectPrioritySchema.default("medium"),
   status: projectStatusSchema.default("pending"),
   progress: z.number().min(0).max(100).default(0),
   startDate: z.coerce.date().optional(),
   deadline: z.coerce.date().optional(),
   technologies: z.array(z.string().trim().min(1).max(50)).max(30).default([]),
   liveUrl: z.string().url().max(2048).optional(),
   repositoryUrl: z.string().url().max(2048).optional(),
});

const updateProjectSchema = z.object({
   name: z.string().trim().min(2).max(150).optional(),
   description: z.string().trim().min(1).max(5000).optional(),
   category: z.string().trim().max(100).optional(),
   budget: z.number().min(0).optional(),
   currency: z.string().length(3).optional(),
   priority: projectPrioritySchema.optional(),
   status: projectStatusSchema.optional(),
   progress: z.number().min(0).max(100).optional(),
   startDate: z.coerce.date().nullable().optional(),
   deadline: z.coerce.date().nullable().optional(),
   technologies: z.array(z.string().trim().min(1).max(50)).optional(),
   liveUrl: z.string().url().max(2048).nullable().optional(),
   repositoryUrl: z.string().url().max(2048).nullable().optional(),
});

const statusSchema = z.object({
   status: projectStatusSchema,
});

// ==========================================
// HELPERS
// ==========================================

function isAdmin(req: Request, res: Response): boolean {
   if (req.user?.role !== "admin") {
      res.status(403).json({
         success: false,
         message: "Admin access required.",
      });
      return false;
   }

   return true;
}

function getProjectId(req: Request): string {
   return String(req.params.projectId ?? "");
}

// ==========================================
// CREATE PROJECT
// POST /api/v1/admin/projects
// ==========================================

export async function createProject(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = createProjectSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid project details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      if (data.deadline && data.startDate && data.deadline < data.startDate) {
         res.status(400).json({
            success: false,
            message: "Deadline cannot be before start date.",
         });
         return;
      }

      if (data.status === "completed" && data.progress !== 100) {
         res.status(400).json({
            success: false,
            message: "Completed projects must have 100% progress.",
         });
         return;
      }

      const client = await User.findOne({
         _id: data.clientId,
         role: "client",
         status: "active",
      }).select("_id");

      if (!client) {
         res.status(404).json({
            success: false,
            message: "Active client not found.",
         });
         return;
      }

      const project = await Project.create({
         name: data.name,
         description: data.description,
         client: client._id,
         category: data.category,
         budget: data.budget,
         currency: data.currency,
         priority: data.priority,
         status: data.status,
         progress: data.status === "completed" ? 100 : data.progress,
         startDate: data.startDate,
         deadline: data.deadline,
         completedAt: data.status === "completed" ? new Date() : null,
         technologies: data.technologies,
         liveUrl: data.liveUrl,
         repositoryUrl: data.repositoryUrl,
         createdBy: req.user!.id,
      });

      res.status(201).json({
         success: true,
         message: "Project created successfully.",
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Create project error");

      res.status(500).json({
         success: false,
         message: "Unable to create project.",
      });
   }
}

// ==========================================
// GET ALL PROJECTS
// GET /api/v1/admin/projects
// ==========================================

export async function getAllProjects(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};

      if (typeof req.query.status === "string") {
         const parsed = projectStatusSchema.safeParse(req.query.status);

         if (!parsed.success) {
            res.status(400).json({
               success: false,
               message: "Invalid project status.",
            });
            return;
         }

         filter.status = parsed.data;
      }

      if (typeof req.query.clientId === "string") {
         if (!isValidObjectId(req.query.clientId)) {
            res.status(400).json({
               success: false,
               message: "Invalid client ID.",
            });
            return;
         }

         filter.client = req.query.clientId;
      }

      const [projects, total] = await Promise.all([
         Project.find(filter)
            .populate("client", "firstName lastName email companyName")
            .populate("createdBy", "firstName lastName email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Project.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         message: "Projects retrieved successfully.",
         data: {
            projects,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
               hasNextPage: skip + projects.length < total,
               hasPreviousPage: page > 1,
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get projects error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve projects.",
      });
   }
}

// ==========================================
// GET SINGLE PROJECT
// GET /api/v1/admin/projects/:projectId
// ==========================================

export async function getProjectById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const projectId = getProjectId(req);

      if (!isValidObjectId(projectId)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID.",
         });
         return;
      }

      const project = await Project.findById(projectId)
         .populate("client", "firstName lastName email companyName")
         .populate("createdBy", "firstName lastName email");

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get project error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve project.",
      });
   }
}

// ==========================================
// UPDATE PROJECT
// PATCH /api/v1/admin/projects/:projectId
// ==========================================

export async function updateProject(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const projectId = getProjectId(req);

      if (!isValidObjectId(projectId)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID.",
         });
         return;
      }

      const parsed = updateProjectSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid project update details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const updates = parsed.data;

      if (Object.keys(updates).length === 0) {
         res.status(400).json({
            success: false,
            message: "Provide at least one field to update.",
         });
         return;
      }

      const project = await Project.findById(projectId);

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Project not found.",
         });
         return;
      }

      const nextStart =
         updates.startDate === undefined
            ? project.startDate
            : updates.startDate;

      const nextDeadline =
         updates.deadline === undefined
            ? project.deadline
            : updates.deadline;

      if (nextStart && nextDeadline && nextDeadline < nextStart) {
         res.status(400).json({
            success: false,
            message: "Deadline cannot be before start date.",
         });
         return;
      }

      if (updates.status === "completed") {
         updates.progress = 100;
         project.completedAt = new Date();
      } else if (updates.status) {
         project.completedAt = null;
      }

      Object.assign(project, updates);

      if (project.status === "completed") {
         project.progress = 100;
      }

      await project.save();

      res.status(200).json({
         success: true,
         message: "Project updated successfully.",
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Update project error");

      res.status(500).json({
         success: false,
         message: "Unable to update project.",
      });
   }
}

// ==========================================
// UPDATE PROJECT STATUS
// PATCH /api/v1/admin/projects/:projectId/status
// ==========================================

export async function updateProjectStatus(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const projectId = getProjectId(req);

      if (!isValidObjectId(projectId)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID.",
         });
         return;
      }

      const parsed = statusSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid project status.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const status = parsed.data.status;

      const update: Record<string, unknown> = {
         status,
         completedAt: status === "completed" ? new Date() : null,
      };

      if (status === "completed") {
         update.progress = 100;
      }

      const project = await Project.findByIdAndUpdate(
         projectId,
         { $set: update },
         { new: true, runValidators: true }
      );

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Project not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Project status updated successfully.",
         data: { project },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Project status error");

      res.status(500).json({
         success: false,
         message: "Unable to update project status.",
      });
   }
}

// ==========================================
// DELETE PROJECT
// DELETE /api/v1/admin/projects/:projectId
// ==========================================

export async function deleteProject(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const projectId = getProjectId(req);

      if (!isValidObjectId(projectId)) {
         res.status(400).json({
            success: false,
            message: "Invalid project ID.",
         });
         return;
      }

      const project = await Project.findById(projectId);

      if (!project) {
         res.status(404).json({
            success: false,
            message: "Project not found.",
         });
         return;
      }

      await project.deleteOne();

      res.status(200).json({
         success: true,
         message: "Project deleted successfully.",
      });
   } catch (error) {
      req.log?.error({ err: error }, "Delete project error");

      res.status(500).json({
         success: false,
         message: "Unable to delete project.",
      });
   }
}

