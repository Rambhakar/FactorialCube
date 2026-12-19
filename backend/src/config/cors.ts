
import type { CorsOptions } from "cors";
import { env } from "./env.js";

const normalizeOrigin = (origin: string): string =>
   origin.replace(/\/+$/, "").toLowerCase();

const allowedOrigins = new Set([
   normalizeOrigin(env.CLIENT_URL),
   "https://factorialcube.in",
   "https://www.factorialcube.in",
]);

export const corsOptions: CorsOptions = {
   origin(origin, callback) {
      if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
         return callback(null, true);
      }

      return callback(
         new Error(`CORS blocked origin: ${origin}`)
      );
   },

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
      "X-Requested-With",
   ],

   optionsSuccessStatus: 204,
};
