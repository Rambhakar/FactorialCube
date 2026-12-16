import { Router } from "express";

import {
   register,
   login,
   refreshSession,
   logout,
   getMe,
} from "../controllers/authController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

// Client registration
router.post("/register", register);

// Admin and client email/password login
router.post("/login", login);

// Existing session refresh
router.post("/refresh", refreshSession);

// Logout
router.post("/logout", logout);

// Current user
router.get("/me", authenticate, getMe);

export default router;