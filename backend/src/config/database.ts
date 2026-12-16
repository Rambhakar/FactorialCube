
import mongoose from "mongoose";
import type { ConnectOptions } from "mongoose";

import { env } from "./env.js";
import { logger } from "./logger.js";

const databaseOptions: ConnectOptions = {
  autoIndex: env.NODE_ENV !== "production",
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
  socketTimeoutMS: 45000,
  maxPoolSize: 20,
  minPoolSize: 2,
};

let eventsRegistered = false;
let connectionPromise: Promise<void> | null = null;

export type DatabaseStatus =
  | "connected"
  | "connecting"
  | "disconnected";

function registerDatabaseEvents(): void {
  if (eventsRegistered) return;

  eventsRegistered = true;

  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connected successfully");
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });

  mongoose.connection.on("error", (error) => {
    logger.error({ err: error }, "MongoDB connection error");
  });
}

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    logger.info("MongoDB is already connected");
    return;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const mongoUri = env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }

  registerDatabaseEvents();

  connectionPromise = (async () => {
    try {
      mongoose.set("strictQuery", true);

      await mongoose.connect(mongoUri, databaseOptions);

      logger.info(
        {
          database: mongoose.connection.name,
          host: mongoose.connection.host,
        },
        "MongoDB connection established"
      );
    } catch (error) {
      logger.error(
        { err: error },
        "MongoDB connection failed"
      );

      throw error;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) return;

  await mongoose.disconnect();

  logger.info("MongoDB disconnected safely");
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): DatabaseStatus {
  const state = mongoose.connection.readyState;

  if (state === 1) return "connected";
  if (state === 2) return "connecting";

  return "disconnected";
}


