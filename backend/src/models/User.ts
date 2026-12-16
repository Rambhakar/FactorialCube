
import {
   Schema,
   model,
   models,
   type HydratedDocument,
   type Model,
} from "mongoose";

import bcrypt from "bcryptjs";

// ==========================================
// USER TYPES
// ==========================================

export type UserRole = "admin" | "client";

export type UserStatus = "active" | "pending" | "suspended";

// ==========================================
// USER INTERFACE
// ==========================================

export interface IUser {
   firstName: string;
   lastName: string;
   email: string;
   password: string;

   role: UserRole;
   status: UserStatus;

   // Basic contact details
   phone?: string;
   companyName?: string;
   website?: string;

   // Address details
   address?: string;
   city?: string;
   state?: string;
   country?: string;

   // Profile details
   bio?: string;
   avatarUrl?: string;

   // Account information
   emailVerifiedAt?: Date | null;
   lastLoginAt?: Date | null;
   passwordChangedAt?: Date | null;

   createdAt: Date;
   updatedAt: Date;
}

// ==========================================
// USER METHODS
// ==========================================

export interface IUserMethods {
   comparePassword(candidatePassword: string): Promise<boolean>;
}

export type UserDocument = HydratedDocument<IUser, IUserMethods>;

type UserModel = Model<IUser, object, IUserMethods>;

// ==========================================
// USER SCHEMA
// ==========================================

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
   {
      // --------------------------------------
      // PERSONAL INFORMATION
      // --------------------------------------

      firstName: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 50,
      },

      lastName: {
         type: String,
         required: true,
         trim: true,
         minlength: 2,
         maxlength: 50,
      },

      email: {
         type: String,
         required: true,
         unique: true,
         lowercase: true,
         trim: true,
         maxlength: 254,
         index: true,
      },

      password: {
         type: String,
         required: true,
         minlength: 12,
         select: false,
      },

      // --------------------------------------
      // ROLE AND ACCOUNT STATUS
      // --------------------------------------

      role: {
         type: String,
         enum: ["admin", "client"],
         default: "client",
         required: true,
         index: true,
      },

      status: {
         type: String,
         enum: ["active", "pending", "suspended"],
         default: "pending",
         required: true,
         index: true,
      },

      // --------------------------------------
      // CONTACT INFORMATION
      // --------------------------------------

      phone: {
         type: String,
         trim: true,
         maxlength: 20,
      },

      companyName: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      website: {
         type: String,
         trim: true,
         maxlength: 255,
      },

      // --------------------------------------
      // ADDRESS INFORMATION
      // --------------------------------------

      address: {
         type: String,
         trim: true,
         maxlength: 300,
      },

      city: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      state: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      country: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      // --------------------------------------
      // PROFILE INFORMATION
      // --------------------------------------

      bio: {
         type: String,
         trim: true,
         maxlength: 1000,
      },

      avatarUrl: {
         type: String,
         trim: true,
         maxlength: 2048,
      },

      // --------------------------------------
      // ACCOUNT ACTIVITY
      // --------------------------------------

      emailVerifiedAt: {
         type: Date,
         default: null,
      },

      lastLoginAt: {
         type: Date,
         default: null,
      },

      passwordChangedAt: {
         type: Date,
         default: null,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
      minimize: true,

      // --------------------------------------
      // REMOVE PRIVATE FIELDS FROM JSON
      // --------------------------------------

      toJSON: {
         transform(_doc, ret) {
            const safe = { ...ret } as Record<string, unknown>;

            delete safe["password"];
            delete safe["__v"];

            return safe;
         },
      },

      toObject: {
         transform(_doc, ret) {
            const safe = { ...ret } as Record<string, unknown>;

            delete safe["password"];
            delete safe["__v"];

            return safe;
         },
      },
   }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

userSchema.index({
   role: 1,
   status: 1,
});

userSchema.index({
   createdAt: -1,
});

// ==========================================
// PASSWORD HASHING
// ==========================================

userSchema.pre("save", async function () {
   if (!this.isModified("password")) {
      return;
   }

   this.password = await bcrypt.hash(this.password, 12);

   this.passwordChangedAt = new Date();
});

// ==========================================
// PASSWORD COMPARISON
// ==========================================

userSchema.methods.comparePassword = async function (
   candidatePassword: string
): Promise<boolean> {
   return bcrypt.compare(candidatePassword, this.password);
};

// ==========================================
// USER MODEL
// ==========================================

const User =
   (models.User as UserModel) ||
   model<IUser, UserModel>("User", userSchema);

export default User;
