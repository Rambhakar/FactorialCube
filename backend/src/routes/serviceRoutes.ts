
import { Router } from "express";

import {
   createService,
   getAllServices,
   getServiceById,
   updateService,
   deleteService,
   updateServiceStatus,
   getPublicServices,
   getPublicServiceBySlug,
} from "../controllers/serviceController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// PUBLIC ROUTES
router.get("/services", getPublicServices);
router.get("/services/slug/:slug", getPublicServiceBySlug);

// ADMIN ROUTES
router.use(
   "/admin/services",
   authenticate,
   authorizeRoles("admin")
);

router.post("/admin/services", createService);
router.get("/admin/services", getAllServices);
router.get("/admin/services/:serviceId", getServiceById);
router.patch("/admin/services/:serviceId", updateService);
router.patch("/admin/services/:serviceId/status", updateServiceStatus);
router.delete("/admin/services/:serviceId", deleteService);

export default router;
