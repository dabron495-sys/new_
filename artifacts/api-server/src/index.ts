import app from "./app";
import { logger } from "./lib/logger";
import { createBot } from "./bot/bot";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

const bot = createBot();
if (bot) {
  bot
    .start({
      onStart: () => logger.info("Telegram bot started (long polling)"),
      drop_pending_updates: true,
    })
    .catch((err) => {
      logger.error({ err }, "Telegram bot failed to start");
    });
}
