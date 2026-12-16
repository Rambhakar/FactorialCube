
import { Router } from "express";

import {
   getMyInvoices,
   getMyInvoiceById,
} from "../controllers/invoiceController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// Client authentication
router.use(authenticate);

// Only logged-in clients
router.use(authorizeRoles("client"));

// GET all logged-in client's invoices
router.get("/", getMyInvoices);

// GET single invoice belonging to logged-in client
router.get("/:invoiceId", getMyInvoiceById);

export default router;


