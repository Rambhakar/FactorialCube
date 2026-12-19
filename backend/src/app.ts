import express, {
   type ErrorRequestHandler,
   type Request,
   type Response,
   type NextFunction,
} from "express";

import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import cookieParser from "cookie-parser";
import { randomUUID } from "node:crypto";

import { env } from "./config/env.js";

// ==========================================
// ROUTE IMPORTS
// ==========================================

import authRoutes from "./routes/authRoutes.js";

import adminRoutes from "./routes/adminRoutes.js";
import adminClientDeleteRoutes from "./routes/adminClientDeleteRoutes.js";

import projectRoutes from "./routes/projectRoutes.js";

import clientRoutes from "./routes/clientRoutes.js";
import clientPasswordRoutes from "./routes/clientPasswordRoutes.js";
import clientInvoiceRoutes from "./routes/clientInvoiceRoutes.js";

import invoiceRoutes from "./routes/invoiceRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import subscriptionRoutes from "./routes/subscriptionRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";

import packageRoutes from "./routes/packageRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import portfolioRoutes from "./routes/portfolioRoutes.js";
import certificateRoutes from "./routes/certificateRoutes.js";
import testimonialRoutes from "./routes/testimonialRoutes.js";

import settingRoutes from "./routes/settingRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";

// ==========================================
// INITIALIZE EXPRESS
// ==========================================

const app = express();

app.set("trust proxy", 1);

app.disable("x-powered-by");

// ==========================================
// SECURITY
// ==========================================

app.use(
   helmet({
      crossOriginResourcePolicy: {
         policy: "cross-origin",
      },
   })
);

// ==========================================
// REQUEST ID
// ==========================================

app.use((_req, res, next) => {
   const requestId = randomUUID();

   res.setHeader("X-Request-ID", requestId);
   res.locals.requestId = requestId;

   next();
});

// ==========================================
// CORS
// ==========================================

app.use(
   cors({
      origin: env.CLIENT_URL,
      credentials: true,
      methods: [
         "GET",
         "POST",
         "PUT",
         "PATCH",
         "DELETE",
         "OPTIONS",
      ],
      allowedHeaders: [
         "Content-Type",
         "Authorization",
         "X-Request-ID",
      ],
   })
);

// ==========================================
// LOGGER
// ==========================================

app.use(
   pinoHttp({
      autoLogging: true,
      quietReqLogger: true,
      genReqId: (_req, res) =>
         res.getHeader("X-Request-ID")?.toString() ||
         randomUUID(),
   })
);

// ==========================================
// WEBHOOK RAW BODY
// IMPORTANT: BEFORE express.json()
// ==========================================

// Razorpay signature verification requires the original raw body.

app.use(
   "/api/v1/webhooks/razorpay",
   express.raw({
      type: "application/json",
      limit: "1mb",
   })
);

app.use(
   "/api/v1/webhooks/phonepe",
   express.raw({
      type: "application/json",
      limit: "1mb",
   })
);

// ==========================================
// BODY PARSERS
// ==========================================

app.use(express.json({ limit: "10mb" }));

app.use(
   express.urlencoded({
      extended: true,
      limit: "10mb",
   })
);

app.use(cookieParser());

// ==========================================
// API RATE LIMIT
// ==========================================

const apiLimiter = rateLimit({
   windowMs: env.RATE_LIMIT_WINDOW_MS,
   limit: env.RATE_LIMIT_MAX_REQUESTS,
   standardHeaders: "draft-7",
   legacyHeaders: false,
   message: {
      success: false,
      message: "Too many requests. Please try again later.",
   },
});

app.use("/api", apiLimiter);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/v1/health", (_req, res) => {
   res.setHeader("Cache-Control", "no-store");

   res.status(200).json({
      success: true,
      message: "FactorialCube API is running",
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId,
   });
});

// ==========================================
// AUTH ROUTES
// ==========================================

app.use("/api/v1/auth", authRoutes);

// ==========================================
// ADMIN CLIENT DELETE ROUTES
// IMPORTANT: BEFORE GENERAL ADMIN ROUTES
// ==========================================

app.use(
   "/api/v1/admin/clients",
   adminClientDeleteRoutes
);

// ==========================================
// ADMIN ROUTES
// ==========================================

app.use("/api/v1/admin", adminRoutes);

// ==========================================
// ADMIN PROJECT ROUTES
// ==========================================

app.use("/api/v1/admin/projects", projectRoutes);

// ==========================================
// CLIENT PASSWORD ROUTES
// IMPORTANT: BEFORE GENERAL CLIENT ROUTES
// ==========================================

app.use(
   "/api/v1/client",
   clientPasswordRoutes
);

// ==========================================
// GENERAL CLIENT ROUTES
// ==========================================

app.use("/api/v1/client", clientRoutes);

// ==========================================
// CLIENT INVOICE ROUTES
// ==========================================

app.use(
   "/api/v1/client/invoices",
   clientInvoiceRoutes
);

// ==========================================
// ADMIN INVOICE ROUTES
// ==========================================

app.use(
   "/api/v1/admin/invoices",
   invoiceRoutes
);

// ==========================================
// PAYMENT ROUTES
// ==========================================

app.use("/api/v1/payments", paymentRoutes);

// ==========================================
// WEBHOOK ROUTES
// ==========================================

// Webhook routers will be registered here after
// their controllers and provider authentication are implemented.
// Keep them separate from client JWT authentication.

// ==========================================
// SUBSCRIPTION ROUTES
// ==========================================

app.use(
   "/api/v1/subscriptions",
   subscriptionRoutes
);

// ==========================================
// SUPPORT ROUTES
// ==========================================

app.use("/api/v1/support", supportRoutes);

// ==========================================
// PACKAGE ROUTES
// ==========================================

app.use("/api/v1", packageRoutes);

// ==========================================
// SERVICE ROUTES
// ==========================================

app.use("/api/v1", serviceRoutes);

// ==========================================
// PORTFOLIO ROUTES
// ==========================================

app.use("/api/v1", portfolioRoutes);

// ==========================================
// CERTIFICATE ROUTES
// ==========================================

app.use("/api/v1", certificateRoutes);

// ==========================================
// TESTIMONIAL ROUTES
// ==========================================

app.use(
   "/api/v1/testimonials",
   testimonialRoutes
);

// ==========================================
// WEBSITE SETTINGS ROUTES
// ==========================================

app.use(
   "/api/v1/settings",
   settingRoutes
);

// ==========================================
// NOTIFICATION ROUTES
// ==========================================

app.use(
   "/api/v1/notifications",
   notificationRoutes
);

// ==========================================
// CONTACT ENQUIRY ROUTES
// ==========================================

app.use(
   "/api/v1/contact",
   contactRoutes
);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((_req: Request, res: Response) => {
   res.status(404).json({
      success: false,
      message: "API endpoint not found",
      requestId: res.locals.requestId,
   });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

const errorHandler: ErrorRequestHandler = (
   error: unknown,
   req,
   res,
   _next: NextFunction
) => {
   const err = error as Error & {
      status?: number;
      statusCode?: number;
      type?: string;
   };

   const statusCode = err.statusCode || err.status || 500;

   const safeStatus =
      statusCode >= 400 && statusCode < 600
         ? statusCode
         : 500;

   const isProduction = env.NODE_ENV === "production";

   req.log.error(
      {
         err,
         requestId: res.locals.requestId,
      },
      "API request failed"
   );

   res.status(safeStatus).json({
      success: false,
      message:
         safeStatus === 500 && isProduction
            ? "Internal server error"
            : err.message || "Something went wrong",
      requestId: res.locals.requestId,
      ...(isProduction
         ? {}
         : { errorType: err.type || err.name }),
   });
};

app.use(errorHandler);

// ==========================================
// EXPORT APP
// ==========================================

export default app;