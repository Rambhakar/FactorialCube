
import { Router } from "express";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
   getMyProfile,
   updateMyProfile,
   getMyProjects,
   getMyProjectById,
   getMyProjectSummary,
} from "../controllers/clientController.js";

import {
   getClientSettings,
   updateClientSettings,
   changeClientPassword,
} from "../controllers/clientSettingsController.js";

import {
   createTicket,
   getMyTickets,
   getMyTicketById,
   replyToTicket,
} from "../controllers/supportController.js";

const router = Router();

// All client routes require authentication and client role.
router.use(authenticate);
router.use(authorizeRoles("client"));

// ==========================================
// CLIENT PROFILE
// ==========================================

router.get("/profile", getMyProfile);
router.put("/profile", updateMyProfile);

// ==========================================
// CLIENT PROJECTS
// ==========================================

router.get("/projects/summary", getMyProjectSummary);
router.get("/projects", getMyProjects);
router.get("/projects/:projectId", getMyProjectById);

// ==========================================
// CLIENT SETTINGS
// ==========================================

router.get("/settings", getClientSettings);
router.put("/settings", updateClientSettings);
router.put("/settings/password", changeClientPassword);

// ==========================================
// CLIENT SUPPORT TICKETS
// ==========================================

router.post("/support", createTicket);
router.get("/support", getMyTickets);
router.get("/support/:ticketId", getMyTicketById);
router.post("/support/:ticketId/replies", replyToTicket);

export default router;
