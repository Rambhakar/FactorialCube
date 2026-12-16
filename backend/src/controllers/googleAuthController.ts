
import type { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { SignJWT } from "jose";

import User from "../models/User.js";
import { env } from "../config/env.js";

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export async function googleAdminLogin(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const { credential } = req.body as {
         credential?: string;
      };

      if (
         typeof credential !== "string" ||
         !credential.trim()
      ) {
         res.status(400).json({
            success: false,
            message: "Google authentication credential is required.",
         });
         return;
      }

      // 1. Verify Google ID token on the backend.
      const ticket = await googleClient.verifyIdToken({
         idToken: credential,
         audience: env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();

      if (
         !payload?.email ||
         payload.email_verified !== true
      ) {
         res.status(401).json({
            success: false,
            message: "Google account verification failed.",
         });
         return;
      }

      // 2. Only the configured administrator email is allowed.
      const email = payload.email.trim().toLowerCase();
      const authorizedEmail = env.ADMIN_EMAIL.trim().toLowerCase();

      if (email !== authorizedEmail) {
         res.status(403).json({
            success: false,
            message: "You are not authorized to access this panel.",
         });
         return;
      }

      // 3. Admin must already exist and be active in MongoDB.
      const user = await User.findOne({ email }).select(
         "firstName lastName email role status avatarUrl"
      );

      if (
         !user ||
         user.role !== "admin" ||
         user.status !== "active"
      ) {
         res.status(403).json({
            success: false,
            message: "Admin access is unavailable.",
         });
         return;
      }

      // 4. Update last login.
      user.lastLoginAt = new Date();
      await user.save();

      // 5. Generate backend access token.
      const secret = new TextEncoder().encode(
         env.JWT_ACCESS_SECRET
      );

      const accessToken = await new SignJWT({
         type: "access",
         role: "admin",
      })
         .setProtectedHeader({ alg: "HS256" })
         .setSubject(user._id.toString())
         .setIssuedAt()
         .setExpirationTime(env.ACCESS_TOKEN_TTL)
         .sign(secret);

      // 6. Return only the authenticated user data.
      res.setHeader("Cache-Control", "no-store");

      res.status(200).json({
         success: true,
         message: "Admin login successful.",
         data: {
            accessToken,
            user: {
               id: user._id.toString(),
               firstName: user.firstName,
               lastName: user.lastName,
               email: user.email,
               role: user.role,
               status: user.status,
               avatarUrl: user.avatarUrl,
            },
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Google admin authentication failed"
      );

      res.status(401).json({
         success: false,
         message: "Google authentication failed. Please try again.",
      });
   }
}
