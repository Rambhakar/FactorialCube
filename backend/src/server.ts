
import app from "./app.js";
import { env } from "./config/env.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "./config/database.js";
import { logger } from "./config/logger.js";

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();

    const server = app.listen(env.PORT, () => {
      logger.info(
        `FactorialCube API running on port ${env.PORT}`
      );
    });

    let isShuttingDown = false;

    const shutdown = (signal: string): void => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      logger.info(
        `${signal} received. Starting graceful shutdown...`
      );

      server.close((error) => {
        if (error) {
          logger.error(
            { err: error },
            "HTTP server shutdown failed"
          );

          process.exitCode = 1;
        }

        void disconnectDatabase()
          .then(() => {
            logger.info(
              "FactorialCube server stopped successfully"
            );

            process.exit();
          })
          .catch((dbError: unknown) => {
            logger.error(
              { err: dbError },
              "Database shutdown failed"
            );

            process.exitCode = 1;
            process.exit();
          });
      });
    };

    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.fatal(
      { err: error },
      "Application startup failed"
    );

    process.exitCode = 1;
  }
}

void bootstrap();
