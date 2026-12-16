
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
   submitContactEnquiry,
   getAllContactEnquiries,
   getContactEnquiryById,
   updateContactEnquiryStatus,
   deleteContactEnquiry,
} from "../controllers/contactController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// PUBLIC CONTACT RATE LIMIT
// ==========================================

const contactLimiter = rateLimit({
   windowMs: 15 * 60 * 1000,
   max: 5,
   standardHeaders: true,
   legacyHeaders: false,

   message: {
      success: false,
      message: "Too many enquiries. Please try again later.",
   },
});

// ==========================================
// PUBLIC ROUTE
// POST /api/v1/contact
// ==========================================

router.post(
   "/",
   contactLimiter,
   submitContactEnquiry
);

// ==========================================
// ADMIN: GET ALL ENQUIRIES
// GET /api/v1/contact/admin
// ==========================================

router.get(
   "/admin",
   authenticate,
   authorizeRoles("admin"),
   getAllContactEnquiries
);

// ==========================================
// ADMIN: GET SINGLE ENQUIRY
// GET /api/v1/contact/admin/:contactId
// ==========================================

router.get(
   "/admin/:contactId",
   authenticate,
   authorizeRoles("admin"),
   getContactEnquiryById
);

// ==========================================
// ADMIN: UPDATE ENQUIRY STATUS
// PATCH /api/v1/contact/admin/:contactId/status
// ==========================================

router.patch(
   "/admin/:contactId/status",
   authenticate,
   authorizeRoles("admin"),
   updateContactEnquiryStatus
);

// ==========================================
// ADMIN: DELETE ENQUIRY
// DELETE /api/v1/contact/admin/:contactId
// ==========================================

router.delete(
   "/admin/:contactId",
   authenticate,
   authorizeRoles("admin"),
   deleteContactEnquiry
);

export default router;
