
import { Router } from "express";

import {
   // Admin payment management
   getAllPayments,
   getPaymentById,
   recordOfflinePayment,
   verifyOfflinePayment,

   // Client payment history
   getMyPayments,
   getMyPaymentById,

   // Online payment gateways
   createOnlinePayment,
   verifyOnlinePayment,
} from "../controllers/paymentController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// AUTHENTICATION
// ==========================================

// All payment routes require authentication.
router.use(authenticate);

// ==========================================
// ADMIN PAYMENT ROUTES
// ==========================================

// GET /api/v1/payments/admin
// Get all payments with pagination and filters.

router.get(
   "/admin",
   authorizeRoles("admin"),
   getAllPayments
);

// ==========================================
// ADMIN OFFLINE PAYMENT ROUTES
// ==========================================

// POST /api/v1/payments/admin/offline
// Record cash or bank transfer payment.

router.post(
   "/admin/offline",
   authorizeRoles("admin"),
   recordOfflinePayment
);

// ==========================================
// ADMIN PAYMENT VERIFICATION
// ==========================================

// POST /api/v1/payments/admin/:paymentId/verify
// Verify pending cash or bank transfer payment.

router.post(
   "/admin/:paymentId/verify",
   authorizeRoles("admin"),
   verifyOfflinePayment
);

// ==========================================
// ADMIN SINGLE PAYMENT
// ==========================================

// GET /api/v1/payments/admin/:paymentId
// Get payment details.

router.get(
   "/admin/:paymentId",
   authorizeRoles("admin"),
   getPaymentById
);

// ==========================================
// CLIENT ONLINE PAYMENT ROUTES
// ==========================================

// POST /api/v1/payments/create
// Create PhonePe or Razorpay payment order.

router.post(
   "/create",
   authorizeRoles("client"),
   createOnlinePayment
);

// ==========================================
// CLIENT ONLINE PAYMENT VERIFICATION
// ==========================================

// POST /api/v1/payments/verify
// Verify PhonePe or Razorpay payment.

router.post(
   "/verify",
   authorizeRoles("client"),
   verifyOnlinePayment
);

// ==========================================
// CLIENT PAYMENT HISTORY
// ==========================================

// GET /api/v1/payments/client
// Get logged-in client's payment history.

router.get(
   "/client",
   authorizeRoles("client"),
   getMyPayments
);

// ==========================================
// CLIENT SINGLE PAYMENT
// ==========================================

// GET /api/v1/payments/client/:paymentId
// Get a specific payment belonging to the client.

router.get(
   "/client/:paymentId",
   authorizeRoles("client"),
   getMyPaymentById
);

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
