
import { Router } from "express";

import {
   createSubscription,
   getAllSubscriptions,
   getSubscriptionById,
   updateSubscription,
   updateSubscriptionStatus,
   getMySubscriptions,
   getMySubscriptionById,
} from "../controllers/subscriptionController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// All subscription routes require authentication
router.use(authenticate);

// ==========================================
// ADMIN SUBSCRIPTION ROUTES
// ==========================================

router.post(
   "/admin",
   authorizeRoles("admin"),
   createSubscription
);

router.get(
   "/admin",
   authorizeRoles("admin"),
   getAllSubscriptions
);

router.get(
   "/admin/:subscriptionId",
   authorizeRoles("admin"),
   getSubscriptionById
);

router.patch(
   "/admin/:subscriptionId",
   authorizeRoles("admin"),
   updateSubscription
);

router.patch(
   "/admin/:subscriptionId/status",
   authorizeRoles("admin"),
   updateSubscriptionStatus
);

// ==========================================
// CLIENT SUBSCRIPTION ROUTES
// ==========================================

router.get(
   "/client",
   authorizeRoles("client"),
   getMySubscriptions
);

router.get(
   "/client/:subscriptionId",
   authorizeRoles("client"),
   getMySubscriptionById
);

export default router;
