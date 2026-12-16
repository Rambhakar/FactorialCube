import { Router } from "express";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
   deleteAdminClient,
} from "../controllers/adminClientDeleteController.js";

const router = Router();

// ==========================================
// ADMIN CLIENT DELETE ROUTE
// ==========================================

// Only authenticated admins can delete client accounts.
router.delete(
   "/:clientId",
   authenticate,
   authorizeRoles("admin"),
   deleteAdminClient
);

export default router;
