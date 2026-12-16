import { Router } from "express";

import {
   createInvoice,
   getAllInvoices,
   getInvoiceById,
   updateInvoice,
   updateInvoiceStatus,
   getMyInvoices,
   getMyInvoiceById,
} from "../controllers/invoiceController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

router.use(authenticate);

// ==========================================
// CLIENT INVOICE ROUTES
// ==========================================

router.get(
   "/client",
   authorizeRoles("client"),
   getMyInvoices
);

router.get(
   "/client/:invoiceId",
   authorizeRoles("client"),
   getMyInvoiceById
);

// ==========================================
// ADMIN INVOICE ROUTES
// ==========================================

router.use(authorizeRoles("admin"));

router.post("/", createInvoice);
router.get("/", getAllInvoices);
router.get("/:invoiceId", getInvoiceById);
router.patch("/:invoiceId", updateInvoice);
router.patch("/:invoiceId/status", updateInvoiceStatus);

export default router;