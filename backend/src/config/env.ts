
import "dotenv/config";
import { z } from "zod";

const optionalString = z.preprocess(
   (value) =>
      typeof value === "string" && value.trim() === ""
         ? undefined
         : value,
   z.string().trim().optional()
);

const optionalUrl = z.preprocess(
   (value) =>
      typeof value === "string" && value.trim() === ""
         ? undefined
         : value,
   z.string().url().optional()
);

const envSchema = z
   .object({
      NODE_ENV: z
         .enum(["development", "production", "test"])
         .default("development"),

      APP_NAME: z.string().default("FactorialCube"),
      PORT: z.coerce.number().int().min(1).max(65535).default(5000),
      CLIENT_URL: z.string().url(),

      // Database
      MONGODB_URI: optionalString,

      // Authentication
      JWT_ACCESS_SECRET: z.string().min(32),
      JWT_REFRESH_SECRET: z.string().min(32),
      ACCESS_TOKEN_TTL: z.string().default("15m"),
      REFRESH_TOKEN_TTL: z.string().default("7d"),

      // Google OAuth
      GOOGLE_CLIENT_ID: optionalString,

      ADMIN_EMAIL: z
         .string()
         .email()
         .default("factorialcube@gmail.com")
         .transform((email) => email.trim().toLowerCase()),

      // Logging
      LOG_LEVEL: z
         .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
         .default("info"),

      // PhonePe
      PHONEPE_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
      PHONEPE_CLIENT_ID: optionalString,
      PHONEPE_CLIENT_SECRET: optionalString,
      PHONEPE_CLIENT_VERSION: z.coerce.number().int().positive().optional(),

      // Razorpay
      RAZORPAY_KEY_ID: optionalString,
      RAZORPAY_KEY_SECRET: optionalString,
      RAZORPAY_WEBHOOK_SECRET: optionalString,

      // Cloudinary
      CLOUDINARY_CLOUD_NAME: optionalString,
      CLOUDINARY_API_KEY: optionalString,
      CLOUDINARY_API_SECRET: optionalString,

      // Email
      SMTP_HOST: optionalString,
      SMTP_PORT: z.coerce.number().int().positive().optional(),
      SMTP_USER: optionalString,
      SMTP_PASSWORD: optionalString,
      EMAIL_FROM: optionalString,

      // WhatsApp
      WHATSAPP_API_URL: optionalUrl,
      WHATSAPP_API_TOKEN: optionalString,
      WHATSAPP_PHONE_NUMBER_ID: optionalString,

      // SMS
      SMS_API_URL: optionalUrl,
      SMS_API_KEY: optionalString,
      SMS_SENDER_ID: optionalString,

      // Backup
      BACKUP_STORAGE_PATH: z.string().default("./backups"),
      BACKUP_RETENTION_DAYS: z.coerce.number().int().positive().default(30),

      // Security
      RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(900000),
      RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(200),
   })
   .superRefine((data, ctx) => {
      if (!data.MONGODB_URI) {
         ctx.addIssue({
            code: "custom",
            path: ["MONGODB_URI"],
            message: "MONGODB_URI is required",
         });
      }

      // PhonePe credentials must be configured together.
      const phonePeValues = [
         data.PHONEPE_CLIENT_ID,
         data.PHONEPE_CLIENT_SECRET,
         data.PHONEPE_CLIENT_VERSION,
      ];

      const phonePeConfigured = phonePeValues.filter(
         (value) => value !== undefined
      ).length;

      if (phonePeConfigured !== 0 && phonePeConfigured !== 3) {
         ctx.addIssue({
            code: "custom",
            path: ["PHONEPE_CLIENT_ID"],
            message:
               "PhonePe client ID, secret and version must all be configured together.",
         });
      }

      // Razorpay credentials must be configured together.
      if (
         Boolean(data.RAZORPAY_KEY_ID) !==
         Boolean(data.RAZORPAY_KEY_SECRET)
      ) {
         ctx.addIssue({
            code: "custom",
            path: ["RAZORPAY_KEY_ID"],
            message:
               "Razorpay key ID and key secret must be configured together.",
         });
      }

      // Production requires at least one payment gateway.
      if (
         data.NODE_ENV === "production" &&
         phonePeConfigured === 0 &&
         !(data.RAZORPAY_KEY_ID && data.RAZORPAY_KEY_SECRET)
      ) {
         ctx.addIssue({
            code: "custom",
            path: ["RAZORPAY_KEY_ID"],
            message:
               "Configure at least one payment gateway before production.",
         });
      }

      if (
         data.NODE_ENV === "production" &&
         data.RAZORPAY_KEY_ID &&
         !data.RAZORPAY_WEBHOOK_SECRET
      ) {
         ctx.addIssue({
            code: "custom",
            path: ["RAZORPAY_WEBHOOK_SECRET"],
            message:
               "Razorpay webhook secret is required in production.",
         });
      }
   });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
   console.error("Invalid environment configuration:");

   for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join(".")}: ${issue.message}`);
   }

   process.exit(1);
}

export const env = Object.freeze(parsed.data);

export type Environment = typeof env;
