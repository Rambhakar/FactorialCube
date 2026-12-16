
import { Router } from "express";

import {
   createPortfolio,
   getAllPortfolio,
   getPortfolioById,
   updatePortfolio,
   updatePortfolioStatus,
   deletePortfolio,
   getPublicPortfolio,
   getPublicPortfolioBySlug,
} from "../controllers/portfolioController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// ==========================================
// PUBLIC PORTFOLIO ROUTES
// No login required
// ==========================================

router.get(
   "/portfolio",
   getPublicPortfolio
);

router.get(
   "/portfolio/slug/:slug",
   getPublicPortfolioBySlug
);

// ==========================================
// ADMIN PORTFOLIO ROUTES
// ==========================================

router.use(
   "/admin/portfolio",
   authenticate,
   authorizeRoles("admin")
);

router.post(
   "/admin/portfolio",
   createPortfolio
);

router.get(
   "/admin/portfolio",
   getAllPortfolio
);

router.get(
   "/admin/portfolio/:portfolioId",
   getPortfolioById
);

router.patch(
   "/admin/portfolio/:portfolioId",
   updatePortfolio
);

router.patch(
   "/admin/portfolio/:portfolioId/status",
   updatePortfolioStatus
);

router.delete(
   "/admin/portfolio/:portfolioId",
   deletePortfolio
);

export default router;
