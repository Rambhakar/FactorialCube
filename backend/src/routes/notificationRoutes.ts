
import { Router } from "express";

import {
   createNotification,
   getAllNotifications,
   getMyNotifications,
   markNotificationAsRead,
   markAllNotificationsAsRead,
   deleteMyNotification,
} from "../controllers/notificationController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// ALL NOTIFICATION ROUTES REQUIRE LOGIN
// ==========================================

router.use(authenticate);

// ==========================================
// ADMIN ROUTES
// ==========================================

// POST /api/v1/notifications/admin
router.post(
   "/admin",
   authorizeRoles("admin"),
   createNotification
);

// GET /api/v1/notifications/admin
router.get(
   "/admin",
   authorizeRoles("admin"),
   getAllNotifications
);

// ==========================================
// ADMIN + CLIENT ROUTES
// ==========================================

// GET /api/v1/notifications
router.get("/", getMyNotifications);

// PATCH /api/v1/notifications/read-all
router.patch("/read-all", markAllNotificationsAsRead);

// PATCH /api/v1/notifications/:notificationId/read
router.patch("/:notificationId/read", markNotificationAsRead);

// DELETE /api/v1/notifications/:notificationId
router.delete("/:notificationId", deleteMyNotification);

export default router;


