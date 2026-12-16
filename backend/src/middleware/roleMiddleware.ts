
import type { Request, Response, NextFunction } from "express";

import type { UserRole } from "../models/User.js";

// ==========================================
// ROLE AUTHORIZATION MIDDLEWARE
// ==========================================

export function authorizeRoles(...allowedRoles: UserRole[]) {
   return (
      req: Request,
      res: Response,
      next: NextFunction
   ): void => {
      // Check authentication first
      if (!req.user) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      // Check user's role
      if (!allowedRoles.includes(req.user.role)) {
         res.status(403).json({
            success: false,
            message: "You do not have permission to access this resource.",
         });
         return;
      }

      next();
   };
}
