
import { Router } from "express";

import {
   createTicket,
   getAllTickets,
   getTicketById,
   getMyTickets,
   getMyTicketById,
   replyToTicket,
   updateTicketStatus,
   updateTicketPriority,
   assignTicket,
} from "../controllers/supportController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// All support routes require authentication
router.use(authenticate);

// ==========================================
// ADMIN SUPPORT ROUTES
// ==========================================

router.get(
   "/admin",
   authorizeRoles("admin"),
   getAllTickets
);

router.get(
   "/admin/:ticketId",
   authorizeRoles("admin"),
   getTicketById
);

router.patch(
   "/admin/:ticketId/status",
   authorizeRoles("admin"),
   updateTicketStatus
);

router.patch(
   "/admin/:ticketId/priority",
   authorizeRoles("admin"),
   updateTicketPriority
);

router.patch(
   "/admin/:ticketId/assign",
   authorizeRoles("admin"),
   assignTicket
);

// ==========================================
// CLIENT SUPPORT ROUTES
// ==========================================

router.post(
   "/client",
   authorizeRoles("client"),
   createTicket
);

router.get(
   "/client",
   authorizeRoles("client"),
   getMyTickets
);

router.get(
   "/client/:ticketId",
   authorizeRoles("client"),
   getMyTicketById
);

// ==========================================
// ADMIN + CLIENT REPLY ROUTE
// ==========================================

router.post(
   "/:ticketId/reply",
   authorizeRoles("admin", "client"),
   replyToTicket
);

export default router;
