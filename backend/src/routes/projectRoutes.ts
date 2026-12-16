
import { Router } from "express";

import {
   createProject,
   getAllProjects,
   getProjectById,
   updateProject,
   updateProjectStatus,
   deleteProject,
} from "../controllers/projectController.js";

import {
   authenticate,
   authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = Router();

// ==========================================
// ADMIN AUTHENTICATION & AUTHORIZATION
// ==========================================

router.use(authenticate);
router.use(authorizeRoles("admin"));

// ==========================================
// PROJECT MANAGEMENT ROUTES
// ==========================================

// Create project
router.post("/", createProject);

// Get all projects
router.get("/", getAllProjects);

// Get single project
router.get("/:projectId", getProjectById);

// Update project
router.patch("/:projectId", updateProject);

// Update project status
router.patch("/:projectId/status", updateProjectStatus);

// Delete project
router.delete("/:projectId", deleteProject);

export default router;
