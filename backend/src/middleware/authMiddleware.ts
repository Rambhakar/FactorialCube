
import type { Request, Response, NextFunction } from "express";
import { jwtVerify, errors as JoseErrors } from "jose";

import User from "../models/User.js";
import { env } from "../config/env.js";
import { isDatabaseConnected } from "../config/database.js";

export interface AuthenticatedUser {
   id: string;
   firstName: string;
   lastName: string;
   email: string;
   role: "admin" | "client";
   status: "active" | "pending" | "suspended";
}

declare global {
   namespace Express {
      interface Request {
         user?: AuthenticatedUser;
      }
   }
}

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export async function authenticate(
   req: Request,
   res: Response,
   next: NextFunction
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         res.status(503).json({
            success: false,
            message: "Database is currently unavailable.",
         });
         return;
      }

      const authorization = req.headers.authorization;

      if (!authorization?.startsWith("Bearer ")) {
         res.status(401).json({
            success: false,
            message: "Authentication token is required.",
         });
         return;
      }

      const token = authorization.slice(7).trim();

      if (!token) {
         res.status(401).json({
            success: false,
            message: "Invalid authentication token.",
         });
         return;
      }

      const { payload } = await jwtVerify(token, accessSecret, {
         algorithms: ["HS256"],
      });

      if (
         payload.type !== "access" ||
         typeof payload.sub !== "string" ||
         (payload.role !== "admin" && payload.role !== "client")
      ) {
         res.status(401).json({
            success: false,
            message: "Invalid authentication token.",
         });
         return;
      }

      const user = await User.findById(payload.sub).select(
         "firstName lastName email role status"
      );

      if (!user) {
         res.status(401).json({
            success: false,
            message: "User account not found.",
         });
         return;
      }

      if (user.status !== "active") {
         res.status(403).json({
            success: false,
            message: "Your account is not active.",
         });
         return;
      }

      // Always trust the current database role, not only the JWT.
      if (user.role !== payload.role) {
         res.status(401).json({
            success: false,
            message: "Invalid authentication token.",
         });
         return;
      }

      req.user = {
         id: user._id.toString(),
         firstName: user.firstName,
         lastName: user.lastName,
         email: user.email,
         role: user.role,
         status: user.status,
      };

      next();
   } catch (error) {
      if (
         error instanceof JoseErrors.JWTExpired ||
         error instanceof JoseErrors.JWTInvalid ||
         error instanceof JoseErrors.JWSSignatureVerificationFailed
      ) {
         res.status(401).json({
            success: false,
            message: "Session expired or invalid. Please login again.",
         });
         return;
      }

      next(error);
   }
}

export function authorizeRoles(
   ...allowedRoles: Array<"admin" | "client">
) {
   return (req: Request, res: Response, next: NextFunction): void => {
      if (!req.user) {
         res.status(401).json({
            success: false,
            message: "Please login first.",
         });
         return;
      }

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

export const adminOnly = authorizeRoles("admin");
export const clientOnly = authorizeRoles("client");

