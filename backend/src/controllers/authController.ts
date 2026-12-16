
import type { Request, Response } from "express";
import { z } from "zod";

import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import { isDatabaseConnected } from "../config/database.js";

import {
   generateAccessToken,
   generateRefreshToken,
   verifyRefreshToken,
   hashToken,
} from "../utils/generateToken.js";

const REFRESH_COOKIE_NAME = "fc_refresh";
const ADMIN_EMAIL = (
   process.env.ADMIN_EMAIL || "factorialcube@gmail.com"
).trim().toLowerCase();

const registerSchema = z.object({
   firstName: z.string().trim().min(2).max(50),
   lastName: z.string().trim().min(2).max(50),
   email: z.string().trim().email().max(254),
   password: z.string().min(12).max(128),
   phone: z.string().trim().max(20).optional(),
   companyName: z.string().trim().max(150).optional(),
});

const loginSchema = z.object({
   email: z.string().trim().email(),
   password: z.string().min(1).max(128),
});

function getRefreshTokenExpiry(): Date {
   const ttl = process.env.REFRESH_TOKEN_TTL || "7d";
   const match = ttl.match(/^(\d+)(s|m|h|d)$/);

   if (!match) {
      throw new Error("Invalid REFRESH_TOKEN_TTL configuration.");
   }

   const amount = Number(match[1]);
   const unit = match[2];

   const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
   };

   return new Date(Date.now() + amount * multipliers[unit]);
}

function setRefreshCookie(res: Response, token: string): void {
   res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: getRefreshTokenExpiry(),
      path: "/api/v1/auth",
   });
}

function clearRefreshCookie(res: Response): void {
   res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/v1/auth",
   });
}

function getClientInfo(req: Request) {
   return {
      ipAddress: req.ip?.slice(0, 64),
      userAgent: req.get("user-agent")?.slice(0, 512),
   };
}

function databaseUnavailable(res: Response): void {
   res.status(503).json({
      success: false,
      message: "Database is currently unavailable.",
   });
}

// CLIENT REGISTRATION
export async function register(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const parsed = registerSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please provide valid registration details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const {
         firstName,
         lastName,
         email,
         password,
         phone,
         companyName,
      } = parsed.data;

      const normalizedEmail = email.toLowerCase();

      // Public registration can never create an admin.
      if (normalizedEmail === ADMIN_EMAIL) {
         res.status(403).json({
            success: false,
            message: "This email cannot be registered as a client.",
         });
         return;
      }

      const existingUser = await User.findOne({
         email: normalizedEmail,
      }).select("_id");

      if (existingUser) {
         res.status(409).json({
            success: false,
            message: "An account with this email already exists.",
         });
         return;
      }

      const user = await User.create({
         firstName,
         lastName,
         email: normalizedEmail,
         password,
         phone,
         companyName,
         role: "client",
         status: "pending",
      });

      res.status(201).json({
         success: true,
         message:
            "Your account has been created. Please wait for account activation.",
         data: {
            user: {
               id: user._id.toString(),
               firstName: user.firstName,
               lastName: user.lastName,
               email: user.email,
               role: user.role,
               status: user.status,
            },
         },
      });
   } catch (error) {
      const mongoError = error as { code?: number };

      if (mongoError.code === 11000) {
         res.status(409).json({
            success: false,
            message: "An account with this email already exists.",
         });
         return;
      }

      console.error("Registration error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to create account right now.",
      });
   }
}

// ADMIN + CLIENT EMAIL/PASSWORD LOGIN
export async function login(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         databaseUnavailable(res);
         return;
      }

      const parsed = loginSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Please enter a valid email and password.",
         });
         return;
      }

      const email = parsed.data.email.toLowerCase();

      const user = await User.findOne({ email }).select("+password");

      if (!user || !(await user.comparePassword(parsed.data.password))) {
         res.status(401).json({
            success: false,
            message: "Invalid email or password.",
         });
         return;
      }

      // The configured admin email must belong to an admin account.
      if (email === ADMIN_EMAIL && user.role !== "admin") {
         res.status(403).json({
            success: false,
            message: "This account is not configured for admin access.",
         });
         return;
      }

      // No other email can use an admin account.
      if (user.role === "admin" && email !== ADMIN_EMAIL) {
         res.status(403).json({
            success: false,
            message: "You are not authorized to access the admin panel.",
         });
         return;
      }

      if (user.status !== "active") {
         res.status(403).json({
            success: false,
            message:
               user.status === "pending"
                  ? "Your account is waiting for activation."
                  : "Your account has been suspended.",
         });
         return;
      }

      const accessToken = await generateAccessToken(
         user._id.toString(),
         user.role
      );

      const refresh = await generateRefreshToken(user._id.toString());

      await RefreshToken.create({
         user: user._id,
         tokenHash: hashToken(refresh.token),
         familyId: refresh.familyId,
         expiresAt: getRefreshTokenExpiry(),
         ...getClientInfo(req),
      });

      user.lastLoginAt = new Date();
      await user.save();

      setRefreshCookie(res, refresh.token);
      res.setHeader("Cache-Control", "no-store");

      res.status(200).json({
         success: true,
         message: "Login successful.",
         data: {
            accessToken,
            user: {
               id: user._id.toString(),
               firstName: user.firstName,
               lastName: user.lastName,
               email: user.email,
               role: user.role,
               status: user.status,
            },
         },
      });
   } catch (error) {
      console.error("Login error:", error);

      res.status(500).json({
         success: false,
         message: "Unable to login right now.",
      });
   }
}

// REFRESH ACCESS TOKEN
export async function refreshSession(
   req: Request,
   res: Response
): Promise<void> {
   try {
      if (!isDatabaseConnected()) {
         clearRefreshCookie(res);
         databaseUnavailable(res);
         return;
      }

      const oldToken = req.cookies?.[REFRESH_COOKIE_NAME] as
         | string
         | undefined;

      if (!oldToken) {
         res.status(401).json({
            success: false,
            message: "Refresh token is missing. Please login again.",
         });
         return;
      }

      const payload = await verifyRefreshToken(oldToken);

      if (
         typeof payload.sub !== "string" ||
         typeof payload.jti !== "string" ||
         typeof payload.familyId !== "string"
      ) {
         clearRefreshCookie(res);
         res.status(401).json({
            success: false,
            message: "Invalid refresh token.",
         });
         return;
      }

      const oldTokenHash = hashToken(oldToken);

      const storedToken = await RefreshToken.findOneAndUpdate(
         {
            tokenHash: oldTokenHash,
            familyId: payload.familyId,
            revokedAt: null,
            expiresAt: { $gt: new Date() },
         },
         {
            $set: {
               revokedAt: new Date(),
               revocationReason: "rotation",
            },
         },
         { new: true }
      );

      if (!storedToken) {
         const previousToken = await RefreshToken.findOne({
            tokenHash: oldTokenHash,
         });

         if (previousToken?.revokedAt) {
            await RefreshToken.updateMany(
               {
                  familyId: previousToken.familyId,
                  revokedAt: null,
               },
               {
                  $set: {
                     revokedAt: new Date(),
                     revocationReason: "security",
                  },
               }
            );
         }

         clearRefreshCookie(res);
         res.status(401).json({
            success: false,
            message: "Session expired or already used. Please login again.",
         });
         return;
      }

      if (storedToken.user.toString() !== payload.sub) {
         clearRefreshCookie(res);
         res.status(401).json({
            success: false,
            message: "Invalid refresh token.",
         });
         return;
      }

      const user = await User.findById(payload.sub).select(
         "firstName lastName email role status"
      );

      if (
         !user ||
         user.status !== "active" ||
         (user.role === "admin" &&
            user.email.toLowerCase() !== ADMIN_EMAIL) ||
         (user.email.toLowerCase() === ADMIN_EMAIL &&
            user.role !== "admin")
      ) {
         await RefreshToken.updateMany(
            {
               familyId: payload.familyId,
               revokedAt: null,
            },
            {
               $set: {
                  revokedAt: new Date(),
                  revocationReason: "security",
               },
            }
         );

         clearRefreshCookie(res);
         res.status(401).json({
            success: false,
            message: "Account is unavailable. Please login again.",
         });
         return;
      }

      const accessToken = await generateAccessToken(
         user._id.toString(),
         user.role
      );

      const nextRefresh = await generateRefreshToken(
         user._id.toString(),
         payload.familyId
      );

      await RefreshToken.create({
         user: user._id,
         tokenHash: hashToken(nextRefresh.token),
         familyId: nextRefresh.familyId,
         expiresAt: getRefreshTokenExpiry(),
         ...getClientInfo(req),
      });

      storedToken.replacedByTokenHash = hashToken(nextRefresh.token);
      await storedToken.save();

      setRefreshCookie(res, nextRefresh.token);
      res.setHeader("Cache-Control", "no-store");

      res.status(200).json({
         success: true,
         message: "Session refreshed successfully.",
         data: { accessToken },
      });
   } catch (error) {
      console.error("Refresh session error:", error);
      clearRefreshCookie(res);

      res.status(401).json({
         success: false,
         message: "Session expired or invalid. Please login again.",
      });
   }
}

// LOGOUT
export async function logout(
   req: Request,
   res: Response
): Promise<void> {
   // Clear browser cookie even if the database is temporarily unavailable.
   const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;

   clearRefreshCookie(res);

   try {
      if (refreshToken && isDatabaseConnected()) {
         await RefreshToken.findOneAndUpdate(
            {
               tokenHash: hashToken(refreshToken),
               revokedAt: null,
            },
            {
               $set: {
                  revokedAt: new Date(),
                  revocationReason: "logout",
               },
            }
         );
      }

      res.status(200).json({
         success: true,
         message: "Logout successful.",
      });
   } catch (error) {
      console.error("Logout error:", error);

      // The browser cookie has already been cleared.
      res.status(200).json({
         success: true,
         message: "Logged out from this device.",
      });
   }
}

// CURRENT LOGGED-IN USER
export async function getMe(
   req: Request,
   res: Response
): Promise<void> {
   if (!req.user) {
      res.status(401).json({
         success: false,
         message: "Please login first.",
      });
      return;
   }

   res.status(200).json({
      success: true,
      data: {
         user: req.user,
      },
   });
}
