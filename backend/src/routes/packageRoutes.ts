
import { Router } from "express";

import {
   createPackage,
   getAllPackages,
   getPackageById,
   updatePackage,
   deletePackage,
   getPublicPackages,
   getPublicPackageBySlug,
} from "../controllers/packageController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// PUBLIC PACKAGE ROUTES
// No login required
// ==========================================

router.get(
   "/packages",
   getPublicPackages
);

router.get(
   "/packages/slug/:slug",
   getPublicPackageBySlug
);

// ==========================================
// ADMIN PACKAGE ROUTES
// Login + Admin role required
// ==========================================

router.use(
   "/admin/packages",
   authenticate,
   authorizeRoles("admin")
);

router.post(
   "/admin/packages",
   createPackage
);

router.get(
   "/admin/packages",
   getAllPackages
);

router.get(
   "/admin/packages/:packageId",
   getPackageById
);

router.patch(
   "/admin/packages/:packageId",
   updatePackage
);

router.delete(
   "/admin/packages/:packageId",
   deletePackage
);

export default router;
