
import { Router } from "express";

import {
   getSettings,
   getPublicSettings,
   updateSettings,
} from "../controllers/settingController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// PUBLIC ROUTE
// ==========================================

// GET /api/v1/settings/public
router.get("/public", getPublicSettings);

// ==========================================
// ADMIN ROUTES
// ==========================================

// GET /api/v1/settings
router.get(
   "/",
   authenticate,
   authorizeRoles("admin"),
   getSettings
);

// PATCH /api/v1/settings
router.patch(
   "/",
   authenticate,
   authorizeRoles("admin"),
   updateSettings
);

export default router;
