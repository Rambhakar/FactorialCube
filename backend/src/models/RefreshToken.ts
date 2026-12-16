
import {
   Schema,
   model,
   models,
   type Types,
} from "mongoose";

// ==========================================
// REFRESH TOKEN TYPES
// ==========================================

export type RefreshTokenRevocationReason =
   | "logout"
   | "rotation"
   | "password_change"
   | "security"
   | "admin_action";

export interface IRefreshToken {
   user: Types.ObjectId;

   // SHA-256 hash of the actual refresh token.
   // Never store the raw token.
   tokenHash: string;

   // Groups rotated tokens belonging to one session.
   familyId: string;

   expiresAt: Date;

   revokedAt?: Date | null;
   revocationReason?: RefreshTokenRevocationReason | null;

   replacedByTokenHash?: string | null;

   ipAddress?: string;
   userAgent?: string;

   createdAt: Date;
   updatedAt: Date;
}

// ==========================================
// REFRESH TOKEN SCHEMA
// ==========================================

const refreshTokenSchema = new Schema<IRefreshToken>(
   {
      user: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
      },

      tokenHash: {
         type: String,
         required: true,
         unique: true,
         select: false,
      },

      familyId: {
         type: String,
         required: true,
         index: true,
      },

      expiresAt: {
         type: Date,
         required: true,
      },

      revokedAt: {
         type: Date,
         default: null,
      },

      revocationReason: {
         type: String,
         enum: [
            "logout",
            "rotation",
            "password_change",
            "security",
            "admin_action",
         ],
         default: null,
      },

      replacedByTokenHash: {
         type: String,
         default: null,
         select: false,
      },

      ipAddress: {
         type: String,
         maxlength: 64,
      },

      userAgent: {
         type: String,
         maxlength: 512,
      },
   },
   {
      timestamps: true,
      versionKey: false,
      strict: true,
   }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

// Find all sessions belonging to a user.
refreshTokenSchema.index({
   user: 1,
   createdAt: -1,
});

// Find token families during rotation/reuse checks.
refreshTokenSchema.index({
   familyId: 1,
   revokedAt: 1,
});

// Automatically delete expired records.
// MongoDB TTL cleanup is asynchronous, not immediate.
refreshTokenSchema.index(
   { expiresAt: 1 },
   { expireAfterSeconds: 0 }
);

// ==========================================
// EXPORT MODEL
// ==========================================

const RefreshToken =
   models.RefreshToken ||
   model<IRefreshToken>(
      "RefreshToken",
      refreshTokenSchema
   );
   
export default RefreshToken;
