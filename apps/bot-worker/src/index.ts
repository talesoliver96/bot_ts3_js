import "dotenv/config";
import pino from "pino";
import Fastify from "fastify";
import { envSchema } from "@suite/shared";
import { InstanceManager } from "./instance-manager.js";

const env = envSchema.parse(process.env);

const logger = pino({
  transport:
    env.NODE_ENV === "development"
      ? {
          target: "pino-pretty",
          options: { translateTime: true },
        }
      : undefined,
});

async function main() {
  logger.info("Iniciando bot worker multi-instancia...");

  const manager = new InstanceManager(logger);
  await manager.start();

  const app = Fastify({
    logger: false,
  });

  app.get("/health", async () => {
    return {
      ok: true,
      service: "bot-worker",
      instances: manager.getRunningInstancesCount(),
    };
  });

  app.post("/reload", async (_request, reply) => {
    try {
      const result = await manager.reload();

      if (!result.ok) {
        return reply.code(500).send(result);
      }

      return reply.send(result);
    } catch (error: any) {
      logger.error(
        {
          errorMessage: error?.message,
          errorMsg: error?.msg,
          errorStack: error?.stack,
        },
        "Erro fatal no endpoint /reload"
      );

      return reply.code(500).send({
        ok: false,
        message: error?.message ?? error?.msg ?? "Erro desconhecido no reload",
      });
    }
  });

  await app.listen({
    port: env.BOT_PORT,
    host: "0.0.0.0",
  });

  logger.info(
    { instances: manager.getRunningInstancesCount(), port: env.BOT_PORT },
    "Bot worker multi-instancia online."
  );
}

main().catch((error) => {
  logger.error(error, "Erro fatal no bot worker");
  process.exit(1);
});