
import { Router } from "express";

import {
   createCertificate,
   getAllCertificates,
   getCertificateById,
   updateCertificate,
   updateCertificateStatus,
   deleteCertificate,
   getPublicCertificates,
   getPublicCertificateBySlug,
} from "../controllers/certificateController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// PUBLIC CERTIFICATE ROUTES
// No login required
// ==========================================

router.get(
   "/certificates",
   getPublicCertificates
);

router.get(
   "/certificates/slug/:slug",
   getPublicCertificateBySlug
);

// ==========================================
// ADMIN CERTIFICATE ROUTES
// Login + Admin role required
// ==========================================

router.use(
   "/admin/certificates",
   authenticate,
   authorizeRoles("admin")
);

router.post(
   "/admin/certificates",
   createCertificate
);

router.get(
   "/admin/certificates",
   getAllCertificates
);

router.get(
   "/admin/certificates/:certificateId",
   getCertificateById
);

router.patch(
   "/admin/certificates/:certificateId",
   updateCertificate
);

router.patch(
   "/admin/certificates/:certificateId/status",
   updateCertificateStatus
);

router.delete(
   "/admin/certificates/:certificateId",
   deleteCertificate
);

export default router;
