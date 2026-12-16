
import { SignJWT, jwtVerify } from "jose";
import { createHash, randomBytes, randomUUID } from "node:crypto";

import { env } from "../config/env.js";
import type { UserRole } from "../models/User.js";

// ==========================================
// TOKEN TYPES
// ==========================================

export interface AccessTokenPayload {
   sub: string;
   role: UserRole;
   type: "access";
}

export interface RefreshTokenPayload {
   sub: string;
   jti: string;
   familyId: string;
   type: "refresh";
}

const encoder = new TextEncoder();

const accessSecret = encoder.encode(env.JWT_ACCESS_SECRET);
const refreshSecret = encoder.encode(env.JWT_REFRESH_SECRET);

// ==========================================
// ACCESS TOKEN GENERATION
// ==========================================

export async function generateAccessToken(
   userId: string,
   role: UserRole
): Promise<string> {
   return new SignJWT({
      role,
      type: "access",
   })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(env.ACCESS_TOKEN_TTL)
      .sign(accessSecret);
}

// ==========================================
// REFRESH TOKEN GENERATION
// ==========================================

export interface GeneratedRefreshToken {
   token: string;
   jti: string;
   familyId: string;
}

export async function generateRefreshToken(
   userId: string,
   familyId: string = randomUUID()
): Promise<GeneratedRefreshToken> {
   const jti = randomUUID();

   const token = await new SignJWT({
      type: "refresh",
      familyId,
   })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(userId)
      .setJti(jti)
      .setIssuedAt()
      .setExpirationTime(env.REFRESH_TOKEN_TTL)
      .sign(refreshSecret);

   return {
      token,
      jti,
      familyId,
   };
}

// ==========================================
// ACCESS TOKEN VERIFICATION
// ==========================================

export async function verifyAccessToken(
   token: string
): Promise<AccessTokenPayload> {
   const { payload } = await jwtVerify(token, accessSecret, {
      algorithms: ["HS256"],
   });

   if (
      typeof payload.sub !== "string" ||
      (payload.role !== "admin" && payload.role !== "client") ||
      payload.type !== "access"
   ) {
      throw new Error("Invalid access token payload");
   }

   return {
      sub: payload.sub,
      role: payload.role,
      type: "access",
   };
}

// ==========================================
// REFRESH TOKEN VERIFICATION
// ==========================================

export async function verifyRefreshToken(
   token: string
): Promise<RefreshTokenPayload> {
   const { payload } = await jwtVerify(token, refreshSecret, {
      algorithms: ["HS256"],
   });

   if (
      typeof payload.sub !== "string" ||
      typeof payload.jti !== "string" ||
      typeof payload.familyId !== "string" ||
      payload.type !== "refresh"
   ) {
      throw new Error("Invalid refresh token payload");
   }

   return {
      sub: payload.sub,
      jti: payload.jti,
      familyId: payload.familyId,
      type: "refresh",
   };
}

// ==========================================
// TOKEN HASHING
// ==========================================

export function hashToken(token: string): string {
   return createHash("sha256")
      .update(token)
      .digest("hex");
}

// ==========================================
// RANDOM TOKEN GENERATION
// ==========================================

export function generateSecureToken(): string {
   return randomBytes(48).toString("hex");
}
