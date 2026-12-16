
import { Router } from "express";

import {
   getAdminDashboard,
   createClient,
   getAllClients,
   getClientById,
   updateClientStatus,
} from "../controllers/adminController.js";

import {
   authenticate,
   authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = Router();

// Admin authentication
router.use(authenticate);
router.use(authorizeRoles("admin"));

// Admin dashboard
router.get("/dashboard", getAdminDashboard);

// Client management
router.post("/clients", createClient);
router.get("/clients", getAllClients);
router.get("/clients/:clientId", getClientById);
router.patch("/clients/:clientId/status", updateClientStatus);

export default router;
