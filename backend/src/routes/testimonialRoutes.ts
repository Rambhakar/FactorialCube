
import { Router } from "express";

import {
   getPublishedTestimonials,
   getAllTestimonials,
   getTestimonialById,
   createTestimonial,
   updateTestimonial,
   deleteTestimonial,
} from "../controllers/testimonialController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// GET /api/v1/testimonials
router.get("/", getPublishedTestimonials);

// ==========================================
// ADMIN ROUTES
// ==========================================

router.use("/admin", authenticate, authorizeRoles("admin"));

// GET /api/v1/testimonials/admin
router.get("/admin", getAllTestimonials);

// GET /api/v1/testimonials/admin/:testimonialId
router.get("/admin/:testimonialId", getTestimonialById);

// POST /api/v1/testimonials/admin
router.post("/admin", createTestimonial);

// PATCH /api/v1/testimonials/admin/:testimonialId
router.patch("/admin/:testimonialId", updateTestimonial);

// DELETE /api/v1/testimonials/admin/:testimonialId
router.delete("/admin/:testimonialId", deleteTestimonial);

export default router;
