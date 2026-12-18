import { Router } from "express";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
   changeClientPassword,
} from "../controllers/clientPasswordController.js";

const router = Router();

// ==========================================
// CLIENT CHANGE PASSWORD
// POST /api/v1/client/settings/change-password
// ==========================================

router.post(
   "/settings/change-password",
   authenticate,
   authorizeRoles("client"),
   changeClientPassword
);

export default router;